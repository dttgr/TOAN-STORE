import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { giftCards } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { withErrorHandling, createSuccessResponse, createErrorResponse } from '@/lib/api/api-utils';
import { logAdminAction } from '@/lib/db/repositories/audit';

/**
 * API Khóa thẻ quà tặng (tạm dừng hoạt động).
 * Quyền: Admin
 */
async function lockGiftCardHandler(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const admin = await requirePermission('write:gift_cards');
  if (!admin) {
    return createErrorResponse('Forbidden', 403);
  }

  const { id: paramId } = await params;
  const id = parseInt(paramId);
  if (isNaN(id)) {
    return createErrorResponse('Invalid ID', 400);
  }

  // Kiểm tra xem thẻ có trong DB không và đang ở trạng thái nào
  const [card] = await db
    .select({
      id: giftCards.id,
      status: giftCards.status,
    })
    .from(giftCards)
    .where(eq(giftCards.id, id))
    .limit(1);

  if (!card) {
    return createErrorResponse('Gift card not found', 404);
  }

  // Chỉ khóa thẻ đang active hoặc inactive
  if (card.status !== 'active' && card.status !== 'inactive') {
    return createErrorResponse('Only active or inactive gift cards can be locked', 400);
  }

  // Khóa thẻ
  await db
    .update(giftCards)
    .set({
      status: 'locked' as any,
      updatedAt: new Date(),
    })
    .where(eq(giftCards.id, id));

  // Thêm log admin
  await logAdminAction(
    admin.userId,
    'lock_gift_card',
    'gift_cards',
    id,
    null,
    { status: 'locked' },
    req
  );

  return createSuccessResponse(null, 'Gift card locked successfully');
}

export const PATCH = withErrorHandling(lockGiftCardHandler);
