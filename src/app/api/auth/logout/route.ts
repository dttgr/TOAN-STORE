import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { AUTH_TOKEN, REFRESH_TOKEN, verifyAuth, verifyRefreshToken } from '@/lib/auth/auth';
import { getRedisConnection } from '@/lib/redis/redis';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * API Đăng xuất người dùng.
 * Quy trình:
 * 1. Thu hồi (revoke) Refresh Token trong Redis để ngăn chặn việc tái sử dụng.
 * 2. Xóa các Cookie định danh (Access Token, Refresh Token, Admin Session).
 */
async function logoutHandler(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get(REFRESH_TOKEN)?.value;

    // Attempt to identify user to revoke in Redis
    let userId = null;
    if (refreshToken) {
      const decoded = verifyRefreshToken(refreshToken);
      if (decoded) userId = decoded.userId;
    }

    if (!userId) {
      const auth = await verifyAuth();
      if (auth) userId = auth.userId;
    }

    // 1. Revoke in Redis
    if (userId) {
      try {
        const redis = getRedisConnection();
        await redis.del(`refresh_token:${userId}`);
        // Session revoked in Redis
      } catch (error) {}
    }

    // 2. Clear Cookies
    cookieStore.delete(AUTH_TOKEN);
    cookieStore.delete(REFRESH_TOKEN);
    cookieStore.delete('toan_admin_session');

    return ResponseWrapper.success(null, 'Logged out successfully');
  } catch (error) {
    console.error('Logout error:', error);
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

export const POST = withRateLimit(logoutHandler, {
  tag: 'auth_logout',
  limit: 30,
  windowMs: 15 * 60 * 1000,
});
