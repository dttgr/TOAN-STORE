import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import {
  AUTH_TOKEN,
  REFRESH_TOKEN,
  verifyRefreshToken,
  generateAccessToken,
  generateRefreshToken,
  isSecureCookie,
} from '@/lib/auth/auth';
import { getRedisConnection } from '@/lib/redis/redis';
import { executeQuery } from '@/lib/db/mysql';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * API Làm mới Token (Token Refresh).
 * Cơ chế bảo mật nâng cao:
 * 1. Token Rotation: Mỗi lần refresh sẽ cấp một cặp Token mới và thu hồi token cũ.
 * 2. Theft Detection: Nếu Refresh Token cũ được dùng lại, hệ thống sẽ coi là bị tấn công và hủy toàn bộ các phiên đăng nhập của người dùng đó.
 * 3. Token Versioning: Kiểm tra phiên bản token (tv) trong DB để hỗ trợ đăng xuất từ xa trên mọi thiết bị.
 */
async function refreshHandler(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const clearAuthCookies = () => {
      cookieStore.delete(AUTH_TOKEN);
      cookieStore.delete(REFRESH_TOKEN);
    };

    const refreshToken = cookieStore.get(REFRESH_TOKEN)?.value;

    if (!refreshToken) {
      clearAuthCookies();
      return ResponseWrapper.unauthorized('No refresh token provided');
    }

    // 1. Verify JWT signature and expiration
    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      clearAuthCookies();
      return ResponseWrapper.unauthorized('Invalid or expired refresh token');
    }

    // 2. Check against Redis (for revocation/rotation)
    let redisToken = null;
    try {
      const redis = getRedisConnection();
      redisToken = await redis.get(`refresh_token:${decoded.userId}`);
    } catch (error) {
      console.error('Redis error during token refresh:', error);
      // Fallback: If Redis is down, we trust the valid JWT for now
      redisToken = refreshToken;
    }

    let isGracePeriod = false;
    let finalNewRefreshToken = null;

    if (redisToken !== refreshToken) {
      // Check if it matches the previous token within the 15-second grace period
      let prevToken = null;
      try {
        const redis = getRedisConnection();
        prevToken = await redis.get(`previous_refresh_token:${decoded.userId}`);
      } catch (e) {}

      if (prevToken === refreshToken) {
        isGracePeriod = true;
        try {
          const redis = getRedisConnection();
          finalNewRefreshToken = await redis.get(`refresh_token:${decoded.userId}`);
        } catch (e) {}
      }

      if (!isGracePeriod) {
        // Potential theft or reused token (Rotation breach)
        const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
        console.warn(`[SECURITY] Refresh token mismatch for user ${decoded.userId} from IP ${ip}`);

        // Revoke all tokens for this user as a precaution if Redis is up
        try {
          const redis = getRedisConnection();
          await redis.del(`refresh_token:${decoded.userId}`);
          await redis.del(`previous_refresh_token:${decoded.userId}`);
        } catch (e) {}

        clearAuthCookies();
        return ResponseWrapper.unauthorized('Token security breach detected');
      }
    }

    // 3. Verify User and Token Version in Database
    const users = (await executeQuery(
      'SELECT id, email, is_active, token_version FROM users WHERE id = ? AND deleted_at IS NULL',
      [decoded.userId]
    )) as any[];

    if (users.length === 0 || !users[0].is_active) {
      clearAuthCookies();
      return ResponseWrapper.unauthorized('User not found or inactive');
    }

    const user = users[0];

    // Security check: Verify token version matches database
    if (decoded.tv !== user.token_version) {
      clearAuthCookies();
      return ResponseWrapper.unauthorized('Session expired. Please log in again.');
    }

    // 4. Generate New Tokens (Rotation)
    const payload = {
      userId: user.id,
      email: user.email,
      tv: user.token_version,
    };
    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken =
      isGracePeriod && finalNewRefreshToken ? finalNewRefreshToken : generateRefreshToken(payload);

    // 4. Update Redis (only if we did NOT reuse the grace period token)
    if (!isGracePeriod || !finalNewRefreshToken) {
      try {
        const redis = getRedisConnection();
        await redis.set(`previous_refresh_token:${decoded.userId}`, refreshToken, 'EX', 15);
        await redis.set(`refresh_token:${decoded.userId}`, newRefreshToken, 'EX', 7 * 24 * 60 * 60);
      } catch (error) {}
    }

    // 5. Set Cookies
    const isProd = process.env.NODE_ENV === 'production';

    cookieStore.set(AUTH_TOKEN, newAccessToken, {
      httpOnly: true,
      path: '/',
      secure: isSecureCookie(),
      maxAge: 15 * 60,
      sameSite: 'strict',
    });

    cookieStore.set(REFRESH_TOKEN, newRefreshToken, {
      httpOnly: true,
      path: '/',
      secure: isSecureCookie(),
      maxAge: 7 * 24 * 60 * 60,
      sameSite: 'strict',
    });

    return ResponseWrapper.success(null, 'Token refreshed successfully');
  } catch (error) {
    console.error('Error in token refresh:', error);
    try {
      const cookieStore = await cookies();
      cookieStore.delete(AUTH_TOKEN);
      cookieStore.delete(REFRESH_TOKEN);
    } catch (e) {}
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

export const POST = withRateLimit(refreshHandler, {
  tag: 'auth-refresh',
  limit: 20,
  windowMs: 15 * 60 * 1000,
});
