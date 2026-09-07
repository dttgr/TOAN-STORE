import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/db/drizzle';
import { users, adminUsers } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import {
  AUTH_TOKEN,
  ADMIN_TOKEN,
  REFRESH_TOKEN,
  verifyAuth,
  checkAdminAuth,
} from '@/lib/auth/auth';
import { getRedisConnection } from '@/lib/redis/redis';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logSecurityEvent } from '@/lib/db/repositories/audit';
import { getClientIp } from '@/lib/security/ip-utils';

export async function POST(req: NextRequest) {
  try {
    const ip = await getClientIp(req);
    const cookieStore = await cookies();
    const body = await req.json().catch(() => ({}));
    const targetType = body.type || 'user'; // 'user' or 'admin'

    if (targetType === 'admin') {
      const adminAuth = await checkAdminAuth();
      if (!adminAuth || !adminAuth.userId) {
        return ResponseWrapper.forbidden('Chỉ quản trị viên mới có thể thu hồi phiên quản trị');
      }

      const adminId = adminAuth.userId;

      // Revoke all admin sessions by incrementing tokenVersion
      await db
        .update(adminUsers)
        .set({ tokenVersion: sql`${adminUsers.tokenVersion} + 1` })
        .where(eq(adminUsers.id, Number(adminId)));

      try {
        const redis = getRedisConnection();
        await redis.del(`admin_auth:${adminId}`);
      } catch (e) {
        console.warn('Redis cleanup failed on revoke all admin sessions:', e);
      }

      cookieStore.delete(ADMIN_TOKEN);
      await logSecurityEvent('admin_revoke_all_sessions', ip, Number(adminId), { targetType });
    } else {
      const auth = await verifyAuth();
      if (!auth || !auth.userId) {
        return ResponseWrapper.unauthorized('Bạn cần đăng nhập để thực hiện thao tác này');
      }

      const userId = auth.userId;

      // Revoke all user sessions by incrementing tokenVersion & deleting Redis keys
      await db
        .update(users)
        .set({ tokenVersion: sql`${users.tokenVersion} + 1` })
        .where(eq(users.id, Number(userId)));

      try {
        const redis = getRedisConnection();
        await redis.del(`refresh_token:${userId}`);
        await redis.del(`sessions:${userId}`);
        await redis.del(`user_auth:${userId}`);
      } catch (e) {
        console.warn('Redis cleanup failed on revoke all sessions:', e);
      }

      cookieStore.delete(AUTH_TOKEN);
      cookieStore.delete(REFRESH_TOKEN);
      await logSecurityEvent('user_revoke_all_sessions', ip, Number(userId), { targetType });
    }

    return ResponseWrapper.success(
      null,
      'Đã đăng xuất và thu hồi toàn bộ phiên làm việc trên các thiết bị thành công'
    );
  } catch (error) {
    console.error('Revoke all sessions error:', error);
    return ResponseWrapper.serverError('Không thể thu hồi phiên làm việc', error);
  }
}
