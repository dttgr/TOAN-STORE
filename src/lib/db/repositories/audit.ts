import { NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';

/**
 * Log an administrative action (Drizzle ORM implementation)
 */
export async function logAdminAction(
  adminId: number | string,
  action: string,
  module: string,
  referenceId: string | number | null = null,
  oldValues: any = null,
  newValues: any = null,
  req?: NextRequest | Request
) {
  try {
    const { db } = await import('../drizzle');
    const { adminActivityLogs } = await import('../schema');

    const { getClientIp } = await import('../../security/ip-utils');
    const ipAddress = req ? await getClientIp(req) : 'system';
    const userAgent = req ? req.headers.get('user-agent') : null;

    const numericAdminId = Number(adminId);
    if (!numericAdminId || numericAdminId <= 0) {
      // Bỏ qua nếu adminId không hợp lệ để tránh vi phạm khóa ngoại admin_activity_logs_ibfk_1
      return;
    }

    const safeEntityId =
      referenceId != null && !isNaN(Number(referenceId)) ? String(referenceId) : null;

    await db.insert(adminActivityLogs).values({
      adminUserId: numericAdminId,
      action,
      entityType: module,
      entityId: safeEntityId,
      oldValues: oldValues || null,
      newValues: newValues || null,
      ipAddress,
      userAgent,
    });

    // --- REAL-TIME SENSITIVE ACTION NOTIFICATION ---
    const sensitiveActions = [
      'DELETE_PRODUCT',
      'DELETE_USER',
      'DELETE_ORDER',
      'UPDATE_SETTINGS',
      'CHANGE_ROLE',
      'GRANT_PERMISSION',
      'ADMIN_LOGIN_SUCCESS',
      'SECURITY_CHANGE',
      'UPDATE_ROLE',
      'CREATE_ROLE',
      'DELETE_ROLE',
      'UPDATE_STAFF',
    ];

    if (sensitiveActions.includes(action.toUpperCase())) {
      const { adminUsers } = await import('../schema');
      const [admin] = await db
        .select({ fullName: adminUsers.fullName })
        .from(adminUsers)
        .where(eq(adminUsers.id, Number(adminId)))
        .limit(1);

      const { notifySensitiveAction } = await import('../../utils/telegram');
      await notifySensitiveAction({
        adminName: admin?.fullName || 'Unknown Admin',
        action,
        module,
        ip: ipAddress,
        details: referenceId ? `Target ID: ${referenceId}` : undefined,
      });
    }
  } catch (error) {
    console.error('Audit Logging Error (Admin):', error);
  }
}

/**
 * Log a security-critical event (Drizzle ORM implementation)
 */
export async function logSecurityEvent(
  eventType:
    | 'login_success'
    | 'login_failed'
    | 'admin_login_success'
    | 'admin_2fa_failed'
    | 'rate_limit_hit'
    | 'unauthorized_access'
    | 'sensitive_change'
    | 'new_device_login'
    | 'admin_revoke_all_sessions'
    | 'user_revoke_all_sessions',
  ip: string,
  userId: number | string | null = null,
  details: any = null,
  adminId: number | string | null = null
) {
  try {
    const { db } = await import('../drizzle');
    const { securityLogs } = await import('../schema');

    await db.insert(securityLogs).values({
      eventType,
      ipAddress: ip,
      userId: userId ? Number(userId) : null,
      adminId: adminId ? Number(adminId) : null,
      details: details || null,
    });
  } catch (error) {
    console.error('Security Logging Error:', error);
  }
}

/**
 * Log a system error (Drizzle ORM implementation)
 */
export async function logSystemError(message: string, error: any, context: any = null) {
  try {
    const { db } = await import('../drizzle');
    const { systemLogs } = await import('../schema');

    const details = {
      error: error instanceof Error ? { message: error.message, stack: error.stack } : error,
      context,
    };

    console.error('🚨 SYSTEM ERROR:', message, details);

    await db.insert(systemLogs).values({
      level: 'error',
      module: context?.module || 'system',
      message,
      details,
    });
  } catch (loggingError) {
    console.error('Failed to write to system_logs:', loggingError);
  }
}

/**
 * Legacy wrapper for createAuditLog
 */
export async function createAuditLog(data: {
  adminId: number;
  action: string;
  targetType: string;
  targetId: string | number;
  details?: any;
  ipAddress?: string;
}) {
  return logAdminAction(
    data.adminId,
    data.action,
    data.targetType,
    data.targetId,
    null,
    data.details
    // We don't have req here in the legacy call, so it will use 'system'
  );
}
