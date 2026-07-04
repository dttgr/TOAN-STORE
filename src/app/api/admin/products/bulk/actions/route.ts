import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { products as productsTable } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { invalidateCachePattern } from '@/lib/redis/cache';
import { deleteProductFromMeilisearch, syncProductToMeilisearch } from '@/lib/search/meilisearch';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids, action, value } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    const productIds = [...new Set(ids.map(Number))].filter((id) => Number.isInteger(id) && id > 0);
    if (productIds.length !== ids.length || productIds.length > 500) {
      return ResponseWrapper.badRequest('Danh sách ID sản phẩm không hợp lệ');
    }

    const permission = action === 'delete' ? 'delete:products' : 'write:products';
    const admin = await requirePermission(permission);
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thao tác sản phẩm');

    if (action === 'delete') {
      await db
        .update(productsTable)
        .set({
          deletedAt: new Date(),
          isActive: 0,
          updatedAt: new Date(),
        })
        .where(inArray(productsTable.id, productIds));

      // Cleanup Meilisearch
      for (const id of productIds) {
        await deleteProductFromMeilisearch(id);
      }
    } else if (action === 'status') {
      await db
        .update(productsTable)
        .set({
          isActive: value ? 1 : 0,
          updatedAt: new Date(),
        })
        .where(inArray(productsTable.id, productIds));

      // Sync Meilisearch
      for (const id of productIds) {
        await syncProductToMeilisearch(id);
      }
    } else if (action === 'restore') {
      await db
        .update(productsTable)
        .set({
          deletedAt: null,
          isActive: 1,
          updatedAt: new Date(),
        })
        .where(inArray(productsTable.id, productIds));

      // Sync Meilisearch
      for (const id of productIds) {
        await syncProductToMeilisearch(id);
      }
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    // Invalidate caches
    await invalidateCachePattern('products:list:*');
    await invalidateCachePattern('search:query:*');

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_${action.toUpperCase()}_PRODUCTS`,
      'products',
      'multiple',
      null,
      { ids: productIds, action, value },
      request
    );

    return ResponseWrapper.success(null, 'Bulk action completed');
  } catch (error) {
    console.error('Bulk action error:', error);
    return ResponseWrapper.serverError('Error performing bulk action');
  }
}
