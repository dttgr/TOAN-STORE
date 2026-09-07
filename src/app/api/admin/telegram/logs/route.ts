import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { db } from '@/lib/db/drizzle';
import { adminActivityLogs, adminUsers } from '@/lib/db/schema';
import { eq, or, desc, like } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission(['read:settings', 'read:audit_logs']);
    if (!admin) {
      return ResponseWrapper.forbidden(
        'Bạn không có quyền xem nhật ký thao tác Telegram (Yêu cầu quyền read:settings hoặc read:audit_logs)'
      );
    }

    const logs = await db
      .select({
        id: adminActivityLogs.id,
        action: adminActivityLogs.action,
        entityType: adminActivityLogs.entityType,
        entityId: adminActivityLogs.entityId,
        oldValues: adminActivityLogs.oldValues,
        newValues: adminActivityLogs.newValues,
        ipAddress: adminActivityLogs.ipAddress,
        createdAt: adminActivityLogs.createdAt,
        adminEmail: adminUsers.email,
        adminFullName: adminUsers.fullName,
      })
      .from(adminActivityLogs)
      .leftJoin(adminUsers, eq(adminActivityLogs.adminUserId, adminUsers.id))
      .where(
        or(
          eq(adminActivityLogs.entityId, 'telegram_bot_config'),
          like(adminActivityLogs.action, '%TELEGRAM%')
        )
      )
      .orderBy(desc(adminActivityLogs.createdAt))
      .limit(30);

    return ResponseWrapper.success(logs, 'Lấy lịch sử thao tác Telegram thành công');
  } catch (error) {
    console.error('[API Telegram Logs GET] Error:', error);
    return ResponseWrapper.serverError('Lỗi máy chủ khi tải nhật ký thao tác');
  }
}
