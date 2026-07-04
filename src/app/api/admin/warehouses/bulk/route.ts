import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { warehouses as warehousesTable } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:warehouses');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thực hiện hành động này');

    const body = await request.json();
    const { ids, action, value } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    if (action === 'delete') {
      await db.delete(warehousesTable).where(inArray(warehousesTable.id, ids));
    } else if (action === 'status') {
      await db
        .update(warehousesTable)
        .set({
          isActive: value ? 1 : 0,
        })
        .where(inArray(warehousesTable.id, ids));
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_${action.toUpperCase()}_WAREHOUSES`,
      'warehouses',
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
