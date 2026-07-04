import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { coupons as couponsTable } from '@/lib/db/schema';
import { inArray, sql } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { invalidateCache } from '@/lib/redis/cache';

export async function POST(request: NextRequest) {
  try {
    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    const { ids, action, value } = body;
    const admin = await requirePermission(
      action === 'delete' ? 'delete:vouchers' : 'write:vouchers'
    );
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền thực hiện thao tác coupon hàng loạt');
    }

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    if (action === 'delete') {
      await db
        .update(couponsTable)
        .set({
          deletedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(inArray(couponsTable.id, ids));
    } else if (action === 'extend') {
      // Logic to extend end date by X days
      const days = parseInt(value || '7');
      await db
        .update(couponsTable)
        .set({
          endsAt: sql`DATE_ADD(${couponsTable.endsAt}, INTERVAL ${days} DAY)`,
          updatedAt: new Date(),
        })
        .where(inArray(couponsTable.id, ids));
    } else if (action === 'restore') {
      await db
        .update(couponsTable)
        .set({
          deletedAt: null,
          updatedAt: new Date(),
        })
        .where(inArray(couponsTable.id, ids));
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    await invalidateCache('promo-codes:available');

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_${action.toUpperCase()}_COUPONS`,
      'coupons',
      'multiple',
      null,
      { ids, action, value },
      request
    );

    return ResponseWrapper.success(null, 'Bulk action completed');
  } catch (error) {
    console.error('Bulk action error:', error);
    return ResponseWrapper.serverError('Error performing bulk action');
  }
}
