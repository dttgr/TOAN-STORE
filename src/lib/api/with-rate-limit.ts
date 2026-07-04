import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { RateLimiter } from './rate-limit';
import { logSecurityEvent } from '../db/repositories/audit';
import { getClientIp } from '../security/ip-utils';
import { ADMIN_TOKEN, AUTH_TOKEN, getJwtSecret } from '../auth/auth';

/**
 * Higher-order function to wrap API route handlers with Rate Limiting
 */
export function withRateLimit<TArgs extends unknown[]>(
  handler: (req: NextRequest, ...args: TArgs) => Promise<NextResponse>,
  config: { tag: string; limit: number; windowMs: number }
) {
  return async (req: NextRequest, ...args: TArgs) => {
    // 1. Get identifier (UserId if available, fallback to IP)
    // [S4 FIX] Dùng getClientIp() an toàn thay vì đọc trực tiếp x-forwarded-for
    const ip = await getClientIp(req);

    let identifier = ip;
    const authCookie = req.cookies.get(AUTH_TOKEN)?.value;
    const adminCookie = req.cookies.get(ADMIN_TOKEN)?.value;

    if (authCookie) {
      try {
        const payload = jwt.verify(authCookie, getJwtSecret()) as {
          userId?: string | number;
          id?: string | number;
        };
        if (payload.userId) identifier = `user:${payload.userId}`;
        else if (payload.id) identifier = `user:${payload.id}`;
      } catch {
        // Fallback to IP if verification fails
      }
    }

    if (identifier === ip && adminCookie) {
      try {
        const payload = jwt.verify(adminCookie, getJwtSecret(), {
          issuer: 'toan-store',
          audience: 'admin',
        }) as {
          userId?: string | number;
          id?: string | number;
        };
        if (payload.userId) identifier = `admin:${payload.userId}`;
        else if (payload.id) identifier = `admin:${payload.id}`;
      } catch {
        // Fallback to IP if verification fails
      }
    }

    // 2. Check rate limit
    const res = await RateLimiter.getInstance(config.tag).check(
      identifier,
      config.limit,
      config.windowMs
    );

    if (!res.success) {
      // Log rate limit hit
      await logSecurityEvent('rate_limit_hit', ip, null, {
        tag: config.tag,
        limit: config.limit,
        windowMs: config.windowMs,
      });

      const retryAfter = Math.ceil((res.reset - Date.now()) / 1000);
      return NextResponse.json(
        {
          success: false,
          message: 'Too many requests. Please try again later.',
          retryAfterSeconds: retryAfter > 0 ? retryAfter : 1,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(retryAfter > 0 ? retryAfter : 1),
          },
        }
      );
    }

    // 3. Call original handler
    const response = await handler(req, ...args);

    // 4. Add rate limit headers to response
    response.headers.set('X-RateLimit-Limit', String(res.limit));
    response.headers.set('X-RateLimit-Remaining', String(res.remaining));
    response.headers.set('X-RateLimit-Reset', String(res.reset));

    return response;
  };
}
