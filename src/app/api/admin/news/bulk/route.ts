import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { news as newsTable } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids, action, value } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    const newsIds = [...new Set(ids.map(Number))].filter((id) => Number.isInteger(id) && id > 0);
    if (newsIds.length !== ids.length || newsIds.length > 200) {
      return ResponseWrapper.badRequest('Danh sách ID tin tức không hợp lệ');
    }

    const permission = action === 'delete' ? 'delete:news' : 'write:news';
    const admin = await requirePermission(permission);
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thao tác tin tức');

    if (action === 'delete') {
      await db.delete(newsTable).where(inArray(newsTable.id, newsIds));
    } else if (action === 'status') {
      await db
        .update(newsTable)
        .set({
          isPublished: value ? 1 : 0,
          publishedAt: value ? new Date() : null,
        })
        .where(inArray(newsTable.id, newsIds));
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_${action.toUpperCase()}_NEWS`,
      'news',
      'multiple',
      null,
      { ids: newsIds, action, value },
      request
    );

    return ResponseWrapper.success(null, 'Bulk action completed');
  } catch (error) {
    console.error('Bulk action error:', error);
    return ResponseWrapper.serverError('Error performing bulk action');
  }
}
