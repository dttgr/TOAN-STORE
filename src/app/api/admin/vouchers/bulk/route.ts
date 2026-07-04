import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { vouchers as vouchersTable } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids, action } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    const voucherIds = [...new Set(ids.map(Number))].filter((id) => Number.isInteger(id) && id > 0);
    if (voucherIds.length !== ids.length || voucherIds.length > 500) {
      return ResponseWrapper.badRequest('Danh sách ID voucher không hợp lệ');
    }

    const permission = action === 'delete' ? 'delete:vouchers' : 'write:vouchers';
    const admin = await requirePermission(permission);
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thao tác voucher');

    if (action === 'delete') {
      await db
        .update(vouchersTable)
        .set({
          deletedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(inArray(vouchersTable.id, voucherIds));
    } else if (action === 'restore') {
      await db
        .update(vouchersTable)
        .set({
          deletedAt: null,
          status: 'active',
          updatedAt: new Date(),
        })
        .where(inArray(vouchersTable.id, voucherIds));
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_${action.toUpperCase()}_VOUCHERS`,
      'vouchers',
      'multiple',
      null,
      { ids: voucherIds, action },
      request
    );

    return ResponseWrapper.success(null, 'Bulk action completed');
  } catch (error) {
    console.error('Bulk voucher action error:', error);
    return ResponseWrapper.serverError('Error performing bulk action');
  }
}
