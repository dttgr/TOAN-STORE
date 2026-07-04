import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { flashSales as flashSalesTable } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { invalidateCache } from '@/lib/redis/cache';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids, action, value } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    const flashSaleIds = [...new Set(ids.map(Number))].filter(
      (id) => Number.isInteger(id) && id > 0
    );
    if (flashSaleIds.length !== ids.length || flashSaleIds.length > 200) {
      return ResponseWrapper.badRequest('Danh sách ID flash sale không hợp lệ');
    }

    const permission = action === 'delete' ? 'delete:flash_sales' : 'write:flash_sales';
    const admin = await requirePermission(permission);
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thao tác flash sale');

    if (action === 'delete') {
      await db
        .update(flashSalesTable)
        .set({
          deletedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(inArray(flashSalesTable.id, flashSaleIds));
    } else if (action === 'status') {
      await db
        .update(flashSalesTable)
        .set({
          isActive: value ? 1 : 0,
          updatedAt: new Date(),
        })
        .where(inArray(flashSalesTable.id, flashSaleIds));
    } else if (action === 'restore') {
      await db
        .update(flashSalesTable)
        .set({
          deletedAt: null,
          updatedAt: new Date(),
        })
        .where(inArray(flashSalesTable.id, flashSaleIds));
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    await invalidateCache('flash-sale:active');

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_${action.toUpperCase()}_FLASH_SALES`,
      'flash_sales',
      'multiple',
      null,
      { ids: flashSaleIds, action, value },
      request
    );

    return ResponseWrapper.success(null, 'Bulk action completed');
  } catch (error) {
    console.error('Bulk flash sale action error:', error);
    return ResponseWrapper.serverError('Error performing bulk action');
  }
}
