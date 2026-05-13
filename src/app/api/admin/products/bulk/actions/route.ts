import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { products as productsTable } from '@/lib/db/schema';
import { inArray, eq, sql } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { invalidateCachePattern } from '@/lib/redis/cache';
import { deleteProductFromMeilisearch, syncProductToMeilisearch } from '@/lib/search/meilisearch';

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
        .update(productsTable)
        .set({
          deletedAt: new Date(),
          isActive: 0,
          updatedAt: new Date(),
        })
        .where(inArray(productsTable.id, ids));

      // Cleanup Meilisearch
      for (const id of ids) {
        await deleteProductFromMeilisearch(id);
      }
    } else if (action === 'status') {
      await db
        .update(productsTable)
        .set({
          isActive: value ? 1 : 0,
          updatedAt: new Date(),
        })
        .where(inArray(productsTable.id, ids));

      // Sync Meilisearch
      for (const id of ids) {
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
      { ids, action, value },
      request
    );

    return ResponseWrapper.success(null, 'Bulk action completed');
  } catch (error) {
    console.error('Bulk action error:', error);
    return ResponseWrapper.serverError('Error performing bulk action');
  }
}
