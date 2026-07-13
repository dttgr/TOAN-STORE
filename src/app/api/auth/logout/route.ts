import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import {
  AUTH_TOKEN,
  ADMIN_TOKEN,
  REFRESH_TOKEN,
  verifyAuth,
  verifyRefreshToken,
} from '@/lib/auth/auth';
import { getRedisConnection } from '@/lib/redis/redis';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * API Đăng xuất người dùng hoặc quản trị viên.
 * Quy trình:
 * 1. Xác định đối tượng đăng xuất (Admin vs User) qua query param ?type= hoặc Referer.
 * 2. Xóa các Cookie định danh tương ứng để tránh bị đăng xuất chéo trên cùng trình duyệt.
 * 3. Nếu là User, thu hồi Refresh Token trong Redis.
 */
async function logoutHandler(req: NextRequest) {
  try {
    const cookieStore = await cookies();

    // 1. Resolve type of logout
    let type = null;
    try {
      const { searchParams } = new URL(req.url);
      type = searchParams.get('type');
    } catch {}

    if (!type) {
      const referer = req.headers.get('referer') || '';
      if (referer.includes('/admin')) {
        type = 'admin';
      } else {
        type = 'user';
      }
    }

    if (type === 'admin') {
      cookieStore.delete(ADMIN_TOKEN);
      return ResponseWrapper.success(null, 'Admin logged out successfully');
    }

    // Default: User Logout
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
