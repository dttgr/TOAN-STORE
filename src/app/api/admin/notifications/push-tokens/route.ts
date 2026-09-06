import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { pushNotificationTokens, users } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { eq, desc, sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/notifications/push-tokens
 * Lấy danh sách token thiết bị đã đăng ký nhận thông báo đẩy kèm thống kê theo nền tảng
 */
export async function GET() {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');

    // 1. Thống kê nền tảng
    const [totalCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(pushNotificationTokens);

    const [iosCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(pushNotificationTokens)
      .where(eq(pushNotificationTokens.platform, 'ios'));

    const [androidCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(pushNotificationTokens)
      .where(eq(pushNotificationTokens.platform, 'android'));

    const [webCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(pushNotificationTokens)
      .where(eq(pushNotificationTokens.platform, 'web'));

    const stats = {
      total: Number(totalCount?.count || 0),
      ios: Number(iosCount?.count || 0),
      android: Number(androidCount?.count || 0),
      web: Number(webCount?.count || 0),
    };

    // 2. Danh sách thiết bị
    const tokens = await db
      .select({
        id: pushNotificationTokens.id,
        userId: pushNotificationTokens.userId,
        deviceToken: pushNotificationTokens.deviceToken,
        platform: pushNotificationTokens.platform,
        deviceName: pushNotificationTokens.deviceName,
        isActive: pushNotificationTokens.isActive,
        lastUsedAt: pushNotificationTokens.lastUsedAt,
        createdAt: pushNotificationTokens.createdAt,
        userEmail: users.email,
        userName: users.fullName,
      })
      .from(pushNotificationTokens)
      .leftJoin(users, eq(pushNotificationTokens.userId, users.id))
      .orderBy(desc(pushNotificationTokens.createdAt))
      .limit(100);

    return ResponseWrapper.success({ stats, data: tokens });
  } catch (error) {
    console.error('[Admin Push Tokens GET Error]:', error);
    return ResponseWrapper.serverError('Lỗi lấy danh sách thiết bị push notification');
  }
}

/**
 * DELETE /api/admin/notifications/push-tokens?id=123
 * Xóa một token thiết bị không còn hoạt động
 */
export async function DELETE(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return ResponseWrapper.badRequest('Thiếu ID thiết bị');
    }

    await db.delete(pushNotificationTokens).where(eq(pushNotificationTokens.id, Number(id)));

    await logAdminAction(
      auth.userId,
      'DELETE_PUSH_TOKEN',
      'push_notification_tokens',
      id,
      null,
      null,
      req
    );

    return ResponseWrapper.success(null, 'Đã xóa token thiết bị');
  } catch (error) {
    console.error('[Admin Push Tokens DELETE Error]:', error);
    return ResponseWrapper.serverError('Lỗi xóa token');
  }
}
