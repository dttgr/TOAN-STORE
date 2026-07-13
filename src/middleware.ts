/**
 * Next.js Edge Middleware.
 * Lớp phòng thủ ngoài cùng (First Line of Defense) của toàn bộ hệ thống.
 * Chạy Độc Lập ở server Edge Vercel TRƯỚC khi Request chạm vào Code API hay DB.
 */
import { NextResponse, NextRequest } from 'next/server';
import { jwtVerify } from 'jose/jwt/verify';

import { getClientIp } from './lib/security/ip-utils';

const AUTH_TOKEN = 'toan_auth_session';
const ADMIN_TOKEN = 'toan_admin_session';
const REFRESH_TOKEN = 'toan_refresh_token';
const DEV_ACCESS_SECRET = 'dev_fallback_access_secret_not_for_production';
const DEV_REFRESH_SECRET = 'dev_fallback_refresh_secret_not_for_production_different';

function normalizeOrigin(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function getRequestOrigin(req: NextRequest): string {
  const forwardedHost = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || req.headers.get('host') || req.nextUrl.host;
  const safeHost = /^[a-z0-9.-]+(?::\d+)?$/i.test(host) ? host : req.nextUrl.host;

  const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const protocol =
    forwardedProto === 'http' || forwardedProto === 'https'
      ? forwardedProto
      : req.nextUrl.protocol.replace(':', '');

  return `${protocol}://${safeHost}`;
}

function redirectUrl(req: NextRequest, pathname: string): URL {
  return new URL(pathname, getRequestOrigin(req));
}

function getJwtSecret(isProd: boolean): string | null {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (isProd) throw new Error('CRITICAL: JWT_SECRET is missing in production environment!');
  return DEV_ACCESS_SECRET;
}

function getRefreshTokenSecret(isProd: boolean): string | null {
  const secret = process.env.REFRESH_TOKEN_SECRET;
  if (secret) return secret;
  if (isProd)
    throw new Error('CRITICAL: REFRESH_TOKEN_SECRET is missing in production environment!');
  return DEV_REFRESH_SECRET;
}

async function verifyJwt(
  token: string | undefined,
  secret: string | null,
  options: { issuer?: string; audience?: string; maxTokenAge: string }
) {
  if (!token || !secret) return false;

  try {
    await jwtVerify(token, new TextEncoder().encode(secret), options);
    return true;
  } catch {
    return false;
  }
}

async function hasValidUserSession(req: NextRequest, isProd: boolean) {
  const accessToken = req.cookies.get(AUTH_TOKEN)?.value;
  const refreshToken = req.cookies.get(REFRESH_TOKEN)?.value;
  const accessSecret = getJwtSecret(isProd);
  const refreshSecret = getRefreshTokenSecret(isProd);

  if (await verifyJwt(accessToken, accessSecret, { maxTokenAge: '15m' })) {
    return true;
  }

  return verifyJwt(refreshToken, refreshSecret, { maxTokenAge: '7d' });
}

function clearCookie(response: NextResponse, name: string) {
  response.cookies.set(name, '', {
    path: '/',
    maxAge: 0,
  });
}

const csrfExemptApiRoutes = [
  '/api/webhooks/sepay',
  '/api/payment/momo/ipn',
  '/api/payment/vnpay/return',
  '/api/payment/qr',
  '/api/v1/external',
  '/api/products/search/visual',
  '/api/chat/gemini',
  '/api/ai/recommend-size',
  '/api/ai/size-recommend',
];

// Routes luôn được phép kể cả khi bảo trì
const MAINTENANCE_EXEMPT_ROUTES = [
  '/maintenance',
  '/admin',
  '/api/admin',
  '/api/maintenance-check',
  '/api/auth',
  '/api/socket',
  '/api/webhooks',
  '/api/payment',
  '/api/cron',
  '/api/v1/external',
  '/_next',
];

/**
 * Kiểm tra chế độ bảo trì bằng cách gọi internal API.
 * Timeout 800ms để không ảnh hưởng đến performance.
 */
async function isMaintenanceMode(req: NextRequest): Promise<boolean> {
  try {
    const baseUrl = req.nextUrl.clone();
    baseUrl.pathname = '/api/maintenance-check';
    baseUrl.search = '';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 800);
    const res = await fetch(baseUrl.toString(), {
      signal: controller.signal,
      headers: { 'x-internal-check': '1' },
    });
    clearTimeout(timeoutId);
    if (!res.ok) return false;
    const json = await res.json();
    return json?.data?.maintenance === true;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isProd = process.env.NODE_ENV === 'production';
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const appOrigin = normalizeOrigin(appUrl) || '';
  const usesHttpsAppUrl = appUrl.startsWith('https://');

  // --- 1. Security Headers & CSP ---
  const scriptSrc = isProd
    ? "script-src 'self' 'unsafe-inline' https://maps.googleapis.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com";
  const cspHeader = `
    default-src 'self';
    ${scriptSrc};
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    img-src 'self' data: https: blob: https://qr.sepay.vn https://*.loca.lt;
    font-src 'self' https://fonts.gstatic.com;
    frame-src 'self' https://www.openstreetmap.org https://maps.google.com https://*.google.com https://*.google.com.vn;
    connect-src 'self' ${appOrigin} https://maps.googleapis.com https://api.toanstore.com https://*.loca.lt ws: wss:;
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    ${isProd && usesHttpsAppUrl ? 'upgrade-insecure-requests;' : ''}
  `
    .replace(/\s{2,}/g, ' ')
    .trim();

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('Content-Security-Policy', cspHeader);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  response.headers.set('Content-Security-Policy', cspHeader);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(self), geolocation=(), interest-cohort=()'
  );

  // Anti Spectre-type attacks
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Resource-Policy', 'cross-origin');

  if (isProd && usesHttpsAppUrl) {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    );
  }

  // --- 2. IP Detection (Consolidated) ---
  const clientIp = await getClientIp(req);

  if (pathname.startsWith('/api/') && !isProd) {
    // Chỉ log ở Dev
    // console.log(`[Edge] Request IP: ${clientIp} -> ${req.method} ${pathname}`);
  }

  // --- 3. Maintenance Mode Check ---
  // Cho phép các route ngoại lệ đi qua: admin, auth, webhook, maintenance page
  const isMaintenanceExempt = MAINTENANCE_EXEMPT_ROUTES.some((route) => pathname.startsWith(route));
  if (!isMaintenanceExempt) {
    const maintenance = await isMaintenanceMode(req);
    if (maintenance) {
      // Nếu là API request → trả về 503
      if (pathname.startsWith('/api/')) {
        return new NextResponse(
          JSON.stringify({
            success: false,
            error: 'Hệ thống đang trong chế độ bảo trì. Vui lòng thử lại sau.',
            code: 'MAINTENANCE_MODE',
          }),
          {
            status: 503,
            headers: {
              'Content-Type': 'application/json',
              'Retry-After': '3600',
            },
          }
        );
      }
      // Nếu là trang web → redirect sang /maintenance
      const maintenanceUrl = redirectUrl(req, '/maintenance');
      return NextResponse.redirect(maintenanceUrl);
    }
  }

  /**
   * 4. CSRF (Cross-Site Request Forgery) Protection - Strict Target

   * Chặn tuyệt đối các domain giả mạo chữ ký. (Ví dụ: evil-toanstore.com)
   */
  if (pathname.startsWith('/api')) {
    const mutatingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
    const isCsrfExempt = csrfExemptApiRoutes.some((route) => pathname.startsWith(route));
    if (mutatingMethods.includes(req.method) && !isCsrfExempt) {
      const origin = req.headers.get('origin') || req.headers.get('referer');
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const selfOrigin = normalizeOrigin(getRequestOrigin(req));
      const allowedOrigins = (process.env.CSRF_ALLOWED_ORIGINS || appUrl)
        .split(',')
        .map((value) => normalizeOrigin(value))
        .filter(Boolean) as string[];
      if (selfOrigin) {
        allowedOrigins.push(selfOrigin);
      }
      const normalizedOrigin = origin ? normalizeOrigin(origin) : null;
      const isOriginSafe = normalizedOrigin !== null && allowedOrigins.includes(normalizedOrigin);

      // CSRF Enterprise Hardened: Chỉ dựa vào Origin + SameSite cookie ở Production
      // BỎ bypass bằng X-Requested-With (isAjaxCheck) vì header này dễ bị fake
      if (isProd) {
        if (!normalizedOrigin || !isOriginSafe) {
          return new NextResponse(
            JSON.stringify({ success: false, message: 'Strict CSRF protection triggered' }),
            { status: 403, headers: { 'Content-Type': 'application/json' } }
          );
        }
      }
    }
  }

  // --- 3. Admin Authentication Logic ---
  // Rất quan trọng: Bỏ qua các route /admin/api để tránh gây lỗi Redirect loop trên API trả về JSON
  // Trick tối ưu Edge CPU: Chỉ Parse/Verify JWT nếu request yêu cầu nhận HTML (Người dùng duyệt web).
  // Các file ảnh, css, js tĩnh bên trong /admin sẽ không kích hoạt hàm bảo mật nặng nề này.
  const acceptHeader = req.headers.get('accept') || '';
  const isHtmlRequest = req.method === 'GET' && acceptHeader.includes('text/html');
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/api') && isHtmlRequest) {
    const token = req.cookies.get(ADMIN_TOKEN)?.value;

    // IP Whitelisting for Admin panel
    const ipWhitelist = process.env.ADMIN_IP_WHITELIST;
    if (ipWhitelist) {
      const allowedIps = ipWhitelist.split(',').map((ip) => ip.trim());
      if (!allowedIps.includes(clientIp) && clientIp !== '127.0.0.1' && clientIp !== '::1') {
        return new NextResponse('Access Denied: Your IP is not whitelisted for admin access.', {
          status: 403,
        });
      }
    }

    // Verify the JWT rigidly with Issuers
    const isAdmin = token
      ? await verifyJwt(token, getJwtSecret(isProd), {
          issuer: 'toan-store',
          audience: 'admin',
          maxTokenAge: '7d',
        })
      : false;

    // Already logged in admin -> redirect to dashboard
    if (pathname.startsWith('/admin/login') && isAdmin) {
      const url = redirectUrl(req, '/admin/dashboard');
      return NextResponse.redirect(url);
    }

    // Not logged in -> redirect to login (Only for non-login pages)
    if (!pathname.startsWith('/admin/login') && !isAdmin) {
      const url = redirectUrl(req, '/admin/login');
      const redirectResponse = NextResponse.redirect(url);
      if (token) clearCookie(redirectResponse, ADMIN_TOKEN);
      return redirectResponse;
    }
  }

  // --- 4. User Authentication Logic ---
  // A. Chặn người dùng đã đăng nhập truy cập lại các trang Auth
  const authRoutes = ['/sign-in', '/sign-up', '/forgot-password', '/reset-password'];
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));
  const hasUserSessionCookie =
    !!req.cookies.get(AUTH_TOKEN)?.value || !!req.cookies.get(REFRESH_TOKEN)?.value;
  const isUserSessionValid = hasUserSessionCookie ? await hasValidUserSession(req, isProd) : false;

  if (isAuthRoute && isUserSessionValid) {
    // Đã có cookie đăng nhập -> Cưỡng chế đá về trang chủ
    const url = redirectUrl(req, '/');
    return NextResponse.redirect(url);
  }

  // B. Bảo vệ các trang Cá nhân (Private Routes) - Yêu cầu phải đăng nhập
  const privateRoutes = ['/account', '/checkout', '/orders', '/wishlist'];
  const isPrivateRoute = privateRoutes.some((route) => pathname.startsWith(route));

  if (isPrivateRoute && !isUserSessionValid) {
    // Chưa đăng nhập mà cố vào trang cá nhân -> Đá ra trang login
    const url = redirectUrl(req, '/sign-in');
    // Lưu lại trang đích để sau khi login xong quay lại (tuỳ chọn)
    url.searchParams.set('returnUrl', pathname);
    const redirectResponse = NextResponse.redirect(url);
    if (hasUserSessionCookie) {
      clearCookie(redirectResponse, AUTH_TOKEN);
      clearCookie(redirectResponse, REFRESH_TOKEN);
    }
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico|images/|.*\\.svg$|.*\\.png$|.*\\.jpg$|.*\\.ico$|.*\\.webp$|monitoring).*)',
  ],
};
