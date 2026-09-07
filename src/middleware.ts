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

/**
 * Fail-fast nếu thiếu JWT_SECRET — bất kể môi trường.
 * Xóa bỏ hardcoded fallback secrets để tránh lỗi bảo mật nghiêm trọng.
 */
function getJwtSecret(_isProd: boolean): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      'FATAL: JWT_SECRET is missing or too short (min 32 chars). Set it in your .env file.'
    );
  }
  return secret;
}

function getAdminJwtSecret(_isProd: boolean): string {
  const secret = process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      'FATAL: ADMIN_JWT_SECRET / JWT_SECRET is missing or too short (min 32 chars). Set it in your .env file.'
    );
  }
  return secret;
}

function getRefreshTokenSecret(_isProd: boolean): string {
  const secret = process.env.REFRESH_TOKEN_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      'FATAL: REFRESH_TOKEN_SECRET is missing or too short (min 32 chars). Set it in your .env file.'
    );
  }
  return secret;
}

function normalizeOrigin(value: string): string | null {
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function getRequestOrigin(req: NextRequest): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (appUrl) {
    const origin = normalizeOrigin(appUrl);
    if (origin) return origin;
  }
  return req.nextUrl.origin;
}

function redirectUrl(req: NextRequest, pathname: string): URL {
  return new URL(pathname, getRequestOrigin(req));
}

async function verifyJwt(
  token: string | undefined,
  secret: string,
  options: { issuer?: string; audience?: string; maxTokenAge: string }
) {
  if (!token) return false;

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

  try {
    const accessSecret = getJwtSecret(isProd);
    const refreshSecret = getRefreshTokenSecret(isProd);

    if (await verifyJwt(accessToken, accessSecret, { maxTokenAge: '15m' })) {
      return true;
    }

    return verifyJwt(refreshToken, refreshSecret, { maxTokenAge: '7d' });
  } catch {
    // Nếu secret không được cấu hình, fail-safe: coi như chưa đăng nhập
    return false;
  }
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

// Edge-compatible in-memory cache for maintenance mode (TTL: 30s)
let cachedMaintenanceState: { value: boolean; expiresAt: number } | null = null;

/**
 * Kiểm tra chế độ bảo trì tương thích 100% với Edge Runtime.
 * Lưu cache trong Edge RAM 30 giây để triệt tiêu overhead gọi HTTP mỗi request,
 * đồng thời không import ioredis vào Edge bundle.
 */
async function isMaintenanceMode(req: NextRequest): Promise<boolean> {
  if (process.env.NODE_ENV === 'test') {
    return false;
  }

  const now = Date.now();
  if (cachedMaintenanceState && now < cachedMaintenanceState.expiresAt) {
    return cachedMaintenanceState.value;
  }

  try {
    const baseUrl = req.nextUrl.clone();
    baseUrl.pathname = '/api/maintenance-check';
    baseUrl.search = '';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 300);
    const res = await fetch(baseUrl.toString(), {
      signal: controller.signal,
      headers: { 'x-internal-check': '1' },
    });
    clearTimeout(timeoutId);
    if (!res.ok) return false;
    const json = await res.json();
    const isMaint = json?.data?.maintenance === true;
    cachedMaintenanceState = { value: isMaint, expiresAt: now + 30000 };
    return isMaint;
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

  const acceptHeader = req.headers.get('accept') || '';
  const isHtmlBrowserRequest = acceptHeader.includes('text/html');

  // --- 0. Enterprise Edge WAF & Scanner Blocker ---
  // A. Block Automated Vulnerability Scanners
  const userAgent = (req.headers.get('user-agent') || '').toLowerCase();
  const BLOCKED_SCANNERS = [
    'sqlmap',
    'nikto',
    'wpscan',
    'acunetix',
    'dirbuster',
    'gobuster',
    'masscan',
    'zgrab',
    'nmap',
    'havij',
    'hydra',
    'metasploit',
    'nessus',
    'qualys',
  ];
  if (BLOCKED_SCANNERS.some((scanner) => userAgent.includes(scanner))) {
    return new NextResponse('Access Denied: Automated vulnerability scanners are blocked.', {
      status: 403,
      headers: {
        'Content-Type': 'text/plain',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  // B. Sensitive File Probe & Honeypot Traps -> Immediate 404 (Stealth)
  const SENSITIVE_PROBES = [
    /^\/(\.env|\.git|\.aws|\.docker|\.ssh|\.svn|\.DS_Store|wp-config|config\.json|web\.config)/i,
    /^\/(phpmyadmin|pma|adminer|wp-login\.php|xmlrpc\.php|eval-stdin\.php|alfa\.php|wso\.php|shell\.php)/i,
    /\.(sql|bak|backup|dump|config|ini|log)$/i,
  ];
  if (SENSITIVE_PROBES.some((regex) => regex.test(pathname))) {
    if (isHtmlBrowserRequest) {
      const notFoundUrl = redirectUrl(req, '/not-found');
      return NextResponse.rewrite(notFoundUrl, { status: 404 });
    }
    return new NextResponse(
      JSON.stringify({
        success: false,
        error: 'Not Found',
        timestamp: new Date().toISOString(),
      }),
      {
        status: 404,
        headers: {
          'Content-Type': 'application/json',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    );
  }

  // C. Stealth 404 for Unauthorized Cron Job Probing (/api/cron/*)
  if (pathname.startsWith('/api/cron')) {
    const authHeader = req.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    const isCronAuthorized = cronSecret && authHeader === `Bearer ${cronSecret}`;
    if (!isCronAuthorized) {
      if (isHtmlBrowserRequest) {
        const notFoundUrl = redirectUrl(req, '/not-found');
        return NextResponse.rewrite(notFoundUrl, { status: 404 });
      }
      return new NextResponse(
        JSON.stringify({
          success: false,
          error: 'Not Found',
          timestamp: new Date().toISOString(),
        }),
        {
          status: 404,
          headers: {
            'Content-Type': 'application/json',
            'X-Content-Type-Options': 'nosniff',
          },
        }
      );
    }
  }

  // C. Malicious Request Payload Filter (SQLi & Path Traversal Edge Filter)
  const queryString = req.nextUrl.search.toLowerCase();
  const pathString = req.nextUrl.pathname.toLowerCase();
  if (
    queryString.includes('union+select') ||
    queryString.includes('union%20select') ||
    queryString.includes('information_schema') ||
    queryString.includes('waitfor+delay') ||
    queryString.includes('benchmark(') ||
    queryString.includes('sleep(') ||
    queryString.includes('../') ||
    queryString.includes('..\\') ||
    queryString.includes('%2e%2e') ||
    pathString.includes('../') ||
    pathString.includes('..\\') ||
    pathString.includes('%2e%2e')
  ) {
    return new NextResponse(
      JSON.stringify({
        success: false,
        error: 'Bad Request: Malicious payload detected',
        timestamp: new Date().toISOString(),
      }),
      {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    );
  }

  // --- 1. Security Headers & CSP ---
  const scriptSrc = isProd
    ? "script-src 'self' 'unsafe-inline' https://maps.googleapis.com https://www.gstatic.com https://translate.googleapis.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://www.gstatic.com https://translate.googleapis.com";
  const cspHeader = `
    default-src 'self';
    ${scriptSrc};
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://www.gstatic.com;
    img-src 'self' data: https: blob: https://qr.sepay.vn https://www.gstatic.com;
    font-src 'self' https://fonts.gstatic.com https://www.gstatic.com;
    frame-src 'self' https://www.openstreetmap.org https://maps.google.com https://*.google.com https://*.google.com.vn;
    connect-src 'self' ${appOrigin} https://maps.googleapis.com https://api.toanstore.com https://translate.googleapis.com ws: wss:;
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
  response.headers.set('X-Permitted-Cross-Domain-Policies', 'none');
  response.headers.set('X-Download-Options', 'noopen');
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=(self), usb=(), display-capture=()'
  );

  // Anti Spectre-type attacks
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  response.headers.set('Cross-Origin-Resource-Policy', 'cross-origin');

  if (isProd && usesHttpsAppUrl) {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=63072000; includeSubDomains; preload'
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
      const allowedOrigins = (process.env.CSRF_ALLOWED_ORIGINS || appUrl)
        .split(',')
        .map((value) => normalizeOrigin(value.trim()))
        .filter(Boolean) as string[];
      const selfOrigin = normalizeOrigin(req.nextUrl.origin);
      if (selfOrigin && !allowedOrigins.includes(selfOrigin)) {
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

  // --- 3. Admin Authentication Logic & Stealth 404 Mode ---
  // A. Protect Admin API routes (/api/admin/*) -> Return 404 Not Found
  if (pathname.startsWith('/api/admin')) {
    const ipWhitelist = process.env.ADMIN_IP_WHITELIST;
    if (ipWhitelist) {
      const allowedIps = ipWhitelist.split(',').map((ip) => ip.trim());
      if (!allowedIps.includes(clientIp)) {
        return new NextResponse(
          JSON.stringify({
            success: false,
            error: 'Not Found',
            timestamp: new Date().toISOString(),
          }),
          {
            status: 404,
            headers: {
              'Content-Type': 'application/json',
              'X-Content-Type-Options': 'nosniff',
            },
          }
        );
      }
    }

    const token = req.cookies.get(ADMIN_TOKEN)?.value;
    const isAdmin = token
      ? await verifyJwt(token, getAdminJwtSecret(isProd), {
          issuer: 'toan-store',
          audience: 'admin',
          maxTokenAge: '7d',
        })
      : false;

    if (!isAdmin) {
      // If user typed /api/admin/... in browser -> Render 404 HTML Webpage!
      if (isHtmlBrowserRequest) {
        const notFoundUrl = redirectUrl(req, '/not-found');
        return NextResponse.rewrite(notFoundUrl, { status: 404 });
      }

      // If programmatic API client (fetch / curl / Postman) -> Return 404 JSON
      return new NextResponse(
        JSON.stringify({
          success: false,
          error: 'Not Found',
          timestamp: new Date().toISOString(),
        }),
        {
          status: 404,
          headers: {
            'Content-Type': 'application/json',
            'X-Content-Type-Options': 'nosniff',
          },
        }
      );
    }
  }

  // B. Protect Admin UI routes (/admin/*) -> Render 404 Not Found page for unauthorized visitors
  if (pathname.startsWith('/admin')) {
    const token = req.cookies.get(ADMIN_TOKEN)?.value;

    // IP Whitelisting for Admin panel (if configured)
    const ipWhitelist = process.env.ADMIN_IP_WHITELIST;
    if (ipWhitelist) {
      const allowedIps = ipWhitelist.split(',').map((ip) => ip.trim());
      if (!allowedIps.includes(clientIp)) {
        const notFoundUrl = redirectUrl(req, '/not-found');
        return NextResponse.rewrite(notFoundUrl, { status: 404 });
      }
    }

    // Verify the JWT rigidly with Issuers
    const isAdmin = token
      ? await verifyJwt(token, getAdminJwtSecret(isProd), {
          issuer: 'toan-store',
          audience: 'admin',
          maxTokenAge: '7d',
        })
      : false;

    // Already logged in admin accessing login page -> redirect to dashboard
    if (pathname.startsWith('/admin/login')) {
      const hasLogoutReason =
        req.nextUrl.searchParams.has('reason') || req.nextUrl.searchParams.has('logout');
      if (isAdmin && !hasLogoutReason) {
        const url = redirectUrl(req, '/admin/dashboard');
        return NextResponse.redirect(url);
      }
      if (hasLogoutReason && token) {
        const res = NextResponse.next();
        clearCookie(res, ADMIN_TOKEN);
        return res;
      }
    }

    // Not logged in accessing any other admin page -> Render 404 Not Found (Stealth Mode)
    if (!pathname.startsWith('/admin/login') && !isAdmin) {
      const notFoundUrl = redirectUrl(req, '/not-found');
      const rewriteResponse = NextResponse.rewrite(notFoundUrl, { status: 404 });
      if (token) clearCookie(rewriteResponse, ADMIN_TOKEN);
      return rewriteResponse;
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
