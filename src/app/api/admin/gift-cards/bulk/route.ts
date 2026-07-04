import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { giftCards } from '@/lib/db/schema';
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

    const cardIds = [...new Set(ids.map(Number))].filter((id) => Number.isInteger(id) && id > 0);
    if (cardIds.length !== ids.length || cardIds.length > 500) {
      return ResponseWrapper.badRequest('Danh sách ID thẻ không hợp lệ');
    }

    const permission = action === 'delete' ? 'delete:gift_cards' : 'write:gift_cards';
    const admin = await requirePermission(permission);
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thao tác thẻ quà tặng');

    if (action === 'delete') {
      await db
        .update(giftCards)
        .set({
          deletedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(inArray(giftCards.id, cardIds));
    } else if (action === 'restore') {
      await db
        .update(giftCards)
        .set({
          deletedAt: null,
          updatedAt: new Date(),
        })
        .where(inArray(giftCards.id, cardIds));
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_${action.toUpperCase()}_GIFT_CARDS`,
      'gift_cards',
      'multiple',
      null,
      { ids: cardIds, action },
      request
    );

    return ResponseWrapper.success(null, 'Bulk action completed');
  } catch (error) {
    console.error('Bulk gift card action error:', error);
    return ResponseWrapper.serverError('Error performing bulk action');
  }
}
