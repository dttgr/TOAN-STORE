import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { adminActivityLogs, adminUsers, securityLogs } from '@/lib/db/schema';
import { eq, and, gte, lte, like, desc, count, sql, or } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';

/**
 * API Báo cáo Kiểm toán (Audit Report).
 * Chức năng:
 * - Liệt kê tất cả hành động admin theo khoảng thời gian
 * - Lọc theo admin, module, loại hành động
 * - Thống kê hoạt động theo admin (ai làm nhiều nhất)
 * - Phát hiện bất thường (Anomaly Detection):
 *   + Admin hoạt động ngoài giờ hành chính
 *   + Số lượng hành động bất thường cao
 *   + Hành động nhạy cảm liên tục
 * - Tổng hợp sự kiện bảo mật (login thất bại, unauthorized access)
 *
 * Bảo mật: Chỉ Super Admin hoặc người có quyền `read:audit_logs`.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:audit_logs');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem báo cáo kiểm soát');
    }

    const { searchParams } = new URL(request.url);
    const startDate =
      searchParams.get('start') ||
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = searchParams.get('end') || new Date().toISOString().split('T')[0];
    const adminIdFilter = searchParams.get('admin_id');
    const moduleFilter = searchParams.get('module');
    const actionFilter = searchParams.get('action');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 200);
    const offset = (page - 1) * limit;

    // Build filters
    const filters = [
      gte(adminActivityLogs.createdAt, sql`${startDate}`),
      lte(adminActivityLogs.createdAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`),
    ];

    if (adminIdFilter) filters.push(eq(adminActivityLogs.adminUserId, parseInt(adminIdFilter)));
    if (moduleFilter) {
      if (moduleFilter === 'orders' || moduleFilter === 'order') {
        const orderFilter = or(
          eq(adminActivityLogs.entityType, 'orders'),
          eq(adminActivityLogs.entityType, 'order')
        );
        if (orderFilter) filters.push(orderFilter);
      } else {
        filters.push(eq(adminActivityLogs.entityType, moduleFilter));
      }
    }
    if (actionFilter) filters.push(like(adminActivityLogs.action, `%${actionFilter}%`));

    const [
      logs,
      totalCount,
      activityByAdmin,
      activityByModule,
      activityByAction,
      sensitiveActions,
      afterHoursActivity,
      securityEvents,
      securitySummary,
    ] = await Promise.all([
      // 1. Danh sách log có phân trang
      db
        .select({
          id: adminActivityLogs.id,
          adminId: adminActivityLogs.adminUserId,
          adminName: adminUsers.fullName,
          adminUsername: adminUsers.username,
          action: adminActivityLogs.action,
          entityType: adminActivityLogs.entityType,
          entityId: adminActivityLogs.entityId,
          oldValues: adminActivityLogs.oldValues,
          newValues: adminActivityLogs.newValues,
          ipAddress: adminActivityLogs.ipAddress,
          userAgent: adminActivityLogs.userAgent,
          createdAt: adminActivityLogs.createdAt,
        })
        .from(adminActivityLogs)
        .leftJoin(adminUsers, eq(adminActivityLogs.adminUserId, adminUsers.id))
        .where(and(...filters))
        .orderBy(desc(adminActivityLogs.createdAt))
        .limit(limit)
        .offset(offset),

      // 2. Tổng số log
      db
        .select({ total: count() })
        .from(adminActivityLogs)
        .where(and(...filters)),

      // 3. Thống kê theo Admin
      db
        .select({
          adminId: adminActivityLogs.adminUserId,
          adminName: adminUsers.fullName,
          actionCount: count(),
          lastActivity: sql<string>`MAX(${adminActivityLogs.createdAt})`,
        })
        .from(adminActivityLogs)
        .leftJoin(adminUsers, eq(adminActivityLogs.adminUserId, adminUsers.id))
        .where(
          and(
            gte(adminActivityLogs.createdAt, sql`${startDate}`),
            lte(adminActivityLogs.createdAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`)
          )
        )
        .groupBy(adminActivityLogs.adminUserId)
        .orderBy(desc(count())),

      // 4. Thống kê theo Module
      db
        .select({
          module: adminActivityLogs.entityType,
          actionCount: count(),
        })
        .from(adminActivityLogs)
        .where(
          and(
            gte(adminActivityLogs.createdAt, sql`${startDate}`),
            lte(adminActivityLogs.createdAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`)
          )
        )
        .groupBy(adminActivityLogs.entityType)
        .orderBy(desc(count())),

      // 5. Thống kê theo loại hành động
      db
        .select({
          action: adminActivityLogs.action,
          actionCount: count(),
        })
        .from(adminActivityLogs)
        .where(
          and(
            gte(adminActivityLogs.createdAt, sql`${startDate}`),
            lte(adminActivityLogs.createdAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`)
          )
        )
        .groupBy(adminActivityLogs.action)
        .orderBy(desc(count())),

      // 6. Hành động nhạy cảm (DELETE, CHANGE_ROLE, UPDATE_SETTINGS)
      db
        .select({
          id: adminActivityLogs.id,
          adminName: adminUsers.fullName,
          action: adminActivityLogs.action,
          entityType: adminActivityLogs.entityType,
          entityId: adminActivityLogs.entityId,
          ipAddress: adminActivityLogs.ipAddress,
          createdAt: adminActivityLogs.createdAt,
        })
        .from(adminActivityLogs)
        .leftJoin(adminUsers, eq(adminActivityLogs.adminUserId, adminUsers.id))
        .where(
          and(
            gte(adminActivityLogs.createdAt, sql`${startDate}`),
            lte(adminActivityLogs.createdAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`),
            sql`${adminActivityLogs.action} REGEXP 'DELETE|CHANGE_ROLE|UPDATE_ROLE|CREATE_STAFF|UPDATE_SETTINGS|APPROVE_REFUND'`
          )
        )
        .orderBy(desc(adminActivityLogs.createdAt))
        .limit(50),

      // 7. Hoạt động ngoài giờ (trước 7h sáng hoặc sau 10h tối)
      db
        .select({
          adminName: adminUsers.fullName,
          action: adminActivityLogs.action,
          ipAddress: adminActivityLogs.ipAddress,
          createdAt: adminActivityLogs.createdAt,
        })
        .from(adminActivityLogs)
        .leftJoin(adminUsers, eq(adminActivityLogs.adminUserId, adminUsers.id))
        .where(
          and(
            gte(adminActivityLogs.createdAt, sql`${startDate}`),
            lte(adminActivityLogs.createdAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`),
            sql`(HOUR(${adminActivityLogs.createdAt}) < 7 OR HOUR(${adminActivityLogs.createdAt}) >= 22)`
          )
        )
        .orderBy(desc(adminActivityLogs.createdAt))
        .limit(30),

      // 8. Sự kiện bảo mật
      db
        .select({
          eventType: securityLogs.eventType,
          ipAddress: securityLogs.ipAddress,
          details: securityLogs.details,
          createdAt: securityLogs.createdAt,
        })
        .from(securityLogs)
        .where(
          and(
            gte(securityLogs.createdAt, sql`${startDate}`),
            lte(securityLogs.createdAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`)
          )
        )
        .orderBy(desc(securityLogs.createdAt))
        .limit(100),

      // 9. Tóm tắt bảo mật
      db
        .select({
          eventType: securityLogs.eventType,
          count: count(),
        })
        .from(securityLogs)
        .where(
          and(
            gte(securityLogs.createdAt, sql`${startDate}`),
            lte(securityLogs.createdAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`)
          )
        )
        .groupBy(securityLogs.eventType)
        .orderBy(desc(count())),
    ]);

    const total = totalCount[0]?.total || 0;

    // Phát hiện bất thường
    const anomalies: Array<{ type: string; severity: string; description: string; details: any }> =
      [];

    // Anomaly 1: Admin nào hành động quá nhiều (>100 actions/ngày)
    const periodDays = Math.max(
      1,
      (new Date(endDate).getTime() - new Date(startDate).getTime()) / (24 * 60 * 60 * 1000)
    );
    activityByAdmin.forEach((a) => {
      const avgPerDay = Number(a.actionCount) / periodDays;
      if (avgPerDay > 100) {
        anomalies.push({
          type: 'HIGH_ACTIVITY',
          severity: 'warning',
          description: `${a.adminName} thực hiện trung bình ${Math.round(avgPerDay)} hành động/ngày — có thể là bot hoặc script tự động.`,
          details: {
            adminId: a.adminId,
            adminName: a.adminName,
            totalActions: Number(a.actionCount),
            avgPerDay: Math.round(avgPerDay),
          },
        });
      }
    });

    // Anomaly 2: Hoạt động ngoài giờ
    if (afterHoursActivity.length > 5) {
      anomalies.push({
        type: 'AFTER_HOURS',
        severity: 'info',
        description: `Phát hiện ${afterHoursActivity.length} hành động ngoài giờ hành chính (trước 7h sáng hoặc sau 10h tối).`,
        details: { count: afterHoursActivity.length },
      });
    }

    // Anomaly 3: Login thất bại nhiều
    const loginFailed = securitySummary.find(
      (s) => s.eventType === 'login_failed' || s.eventType === 'admin_2fa_failed'
    );
    if (loginFailed && Number(loginFailed.count) > 10) {
      anomalies.push({
        type: 'BRUTE_FORCE_ATTEMPT',
        severity: 'critical',
        description: `Phát hiện ${loginFailed.count} lần đăng nhập thất bại — có thể là tấn công brute-force.`,
        details: { eventType: loginFailed.eventType, count: Number(loginFailed.count) },
      });
    }

    return ResponseWrapper.success({
      // Thông tin báo cáo
      reportPeriod: { start: startDate, end: endDate },

      // Danh sách log chi tiết
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },

      // Thống kê
      statistics: {
        totalActions: total,
        byAdmin: activityByAdmin.map((a) => ({
          adminId: a.adminId,
          adminName: a.adminName,
          actions: Number(a.actionCount),
          lastActivity: a.lastActivity,
        })),
        byModule: activityByModule.map((m) => ({
          module: m.module,
          actions: Number(m.actionCount),
        })),
        byAction: activityByAction.map((a) => ({
          action: a.action,
          count: Number(a.actionCount),
        })),
      },

      // Hành động nhạy cảm
      sensitiveActions: sensitiveActions.map((s) => ({
        id: s.id,
        admin: s.adminName,
        action: s.action,
        module: s.entityType,
        targetId: s.entityId,
        ip: s.ipAddress,
        time: s.createdAt,
      })),

      // Hoạt động ngoài giờ
      afterHoursActivity: afterHoursActivity.map((a) => ({
        admin: a.adminName,
        action: a.action,
        ip: a.ipAddress,
        time: a.createdAt,
      })),

      // Sự kiện bảo mật
      security: {
        summary: securitySummary.map((s) => ({
          type: s.eventType,
          count: Number(s.count),
        })),
        recentEvents: securityEvents.slice(0, 20).map((e) => ({
          type: e.eventType,
          ip: e.ipAddress,
          details: e.details,
          time: e.createdAt,
        })),
      },

      // Cảnh báo bất thường
      anomalies,
    });
  } catch (error) {
    console.error('Audit Report Error:', error);
    return ResponseWrapper.serverError('Lỗi khi tạo báo cáo kiểm toán', error);
  }
}
