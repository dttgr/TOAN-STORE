import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { flashSales as flashSalesTable } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { invalidateCache } from '@/lib/redis/cache';

export async function POST(request: NextRequest) {
  try {
    const admin = await checkAdminAuth();
    if (!admin) return ResponseWrapper.unauthorized();

    const body = await request.json();
    const { ids, action, value } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    if (action === 'delete') {
      await db
        .update(flashSalesTable)
        .set({
          deletedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(inArray(flashSalesTable.id, ids));
    } else if (action === 'status') {
      await db
        .update(flashSalesTable)
        .set({
          isActive: value ? 1 : 0,
          updatedAt: new Date(),
        })
        .where(inArray(flashSalesTable.id, ids));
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
      { ids, action, value },
      request
    );

    return ResponseWrapper.success(null, 'Bulk action completed');
  } catch (error) {
    console.error('Bulk flash sale action error:', error);
    return ResponseWrapper.serverError('Error performing bulk action');
  }
}
