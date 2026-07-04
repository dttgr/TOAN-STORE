import { db } from '@/lib/db/drizzle';
import { adminAuditLogs } from '@/lib/db/schema';
import { NextRequest } from 'next/server';
import { getClientIp } from './ip-utils';

interface LogAuditOptions {
  req?: NextRequest;
  adminId?: number | null;
  adminEmail?: string | null;
  action: string; // e.g. 'UPDATE_PRODUCT', 'DELETE_USER', 'CANCEL_ORDER', 'CHANGE_SETTING'
  targetType?: string; // e.g. 'product', 'user', 'order', 'setting'
  targetId?: string | number;
  details?: Record<string, any>;
}

/**
 * Service ghi lại nhật ký hành động Admin vào Database để kiểm soát bảo mật.
 */
export async function logAuditAction(options: LogAuditOptions): Promise<void> {
  try {
    let ipAddress = '127.0.0.1';
    let userAgent = '';

    if (options.req) {
      ipAddress = await getClientIp(options.req);
      userAgent = options.req.headers.get('user-agent') || '';
    }

    await db.insert(adminAuditLogs).values({
      adminId: options.adminId ? Number(options.adminId) : null,
      adminEmail: options.adminEmail || null,
      action: options.action,
      targetType: options.targetType || null,
      targetId: options.targetId ? String(options.targetId) : null,
      details: options.details ? options.details : null,
      ipAddress,
      userAgent,
    });
  } catch (error) {
    console.error('[AuditLogger Error] Failed to write audit log:', error);
  }
}
