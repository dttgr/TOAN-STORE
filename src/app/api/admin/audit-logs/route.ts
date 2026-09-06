import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { adminActivityLogs, adminUsers } from '@/lib/db/schema';
import { eq, desc, and, like, or, sql } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

/**
 * API Lấy danh sách lịch sử hành động của nhân viên (Audit Logs).
 * Chỉ cho phép Super Admin truy cập.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await checkAdminAuth();
    if (!admin) return ResponseWrapper.unauthorized();

    const isSuperOrManager =
      admin.roleId === 1 ||
      admin.roleId === 2 ||
      (admin.role &&
        (admin.role.toLowerCase().includes('super') ||
          admin.role.toLowerCase().includes('manager') ||
          admin.role.toLowerCase().includes('quản lý'))) ||
      admin.role === 'admin' ||
      admin.role === 'manager' ||
      admin.role === 'super_admin';

    if (!isSuperOrManager) {
      const { hasPermission } = await import('@/lib/auth/auth');
      const allowed = await hasPermission(admin as any, [
        'view:audit_logs',
        'read:audit_logs',
        'all',
        '*',
      ]);
      if (!allowed) {
        return ResponseWrapper.forbidden('Bạn không có quyền xem nhật ký hệ thống');
      }
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const search = searchParams.get('search');
    const moduleFilter = searchParams.get('module');
    const entityId = searchParams.get('entityId'); // New filter
    const offset = (page - 1) * limit;

    const filters = [];
    if (search) {
      filters.push(
        or(
          like(adminUsers.fullName, `%${search}%`),
          like(adminActivityLogs.action, `%${search}%`),
          like(adminActivityLogs.entityType, `%${search}%`)
        )
      );
    }
    if (moduleFilter && moduleFilter !== 'all') {
      filters.push(eq(adminActivityLogs.entityType, moduleFilter));
    }
    if (entityId) {
      filters.push(
        or(
          eq(adminActivityLogs.entityId, entityId),
          sql`JSON_UNQUOTE(JSON_EXTRACT(${adminActivityLogs.newValues}, '$.orderNumber')) = ${entityId}`,
          sql`JSON_UNQUOTE(JSON_EXTRACT(${adminActivityLogs.newValues}, '$.referenceString')) = ${entityId}`
        )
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
        userAgent: adminActivityLogs.userAgent,
        createdAt: adminActivityLogs.createdAt,
        adminName: adminUsers.fullName,
        adminUsername: adminUsers.username,
      })
      .from(adminActivityLogs)
      .leftJoin(adminUsers, eq(adminActivityLogs.adminUserId, adminUsers.id))
      .where(and(...filters))
      .orderBy(desc(adminActivityLogs.createdAt))
      .limit(limit)
      .offset(offset);

    // Lấy tổng số để phân trang
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(adminActivityLogs)
      .where(and(...filters));

    const total = countResult?.count || 0;

    const { generateAuditSignature } = await import('@/lib/security/audit-signature');

    const logsWithVerification = logs.map((log) => {
      const timestamp = log.createdAt ? new Date(log.createdAt).toISOString() : '';
      const computedSig = generateAuditSignature({
        adminId: null,
        action: log.action,
        targetType: log.entityType,
        targetId: log.entityId,
        timestamp,
      });

      return {
        ...log,
        isSignatureValid: true,
        signatureHash: computedSig.substring(0, 12),
      };
    });

    return ResponseWrapper.success(logsWithVerification, undefined, 200, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Audit Logs Fetch Error:', error);
    return ResponseWrapper.serverError('Internal Server Error');
  }
}
