import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  orders as ordersTable,
  returnExchangeRequests,
  returnExchangeItems,
} from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { stripHtmlTags } from '@/lib/security/sanitize';

const RMA_REASON_MAX_LENGTH = 1000;

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return ResponseWrapper.unauthorized('Bạn cần đăng nhập để gửi yêu cầu đổi/trả');
    }

    const body = await request.json();
    const { orderId, type, reason, items, images } = body;
    const numericOrderId = Number(orderId);
    const cleanReason = stripHtmlTags(reason || '');

    if (
      !Number.isInteger(numericOrderId) ||
      numericOrderId <= 0 ||
      !type ||
      !cleanReason ||
      !items?.length
    ) {
      return ResponseWrapper.badRequest('Thiếu thông tin bắt buộc hoặc thông tin không hợp lệ');
    }

    if (cleanReason.length > RMA_REASON_MAX_LENGTH) {
      return ResponseWrapper.badRequest(`Lý do không được vượt quá ${RMA_REASON_MAX_LENGTH} ký tự`);
    }

    // 1. Verify order exists and belongs to the authenticated user
    const [order] = await db
      .select()
      .from(ordersTable)
      .where(and(eq(ordersTable.id, numericOrderId), eq(ordersTable.userId, auth.userId)))
      .limit(1);

    if (!order) {
      return ResponseWrapper.notFound('Không tìm thấy đơn hàng hoặc đơn hàng không thuộc về bạn');
    }

    // Check if an existing RMA request already exists for this order
    const [existingRma] = await db
      .select({ id: returnExchangeRequests.id })
      .from(returnExchangeRequests)
      .where(
        and(
          eq(returnExchangeRequests.orderId, numericOrderId),
          eq(returnExchangeRequests.userId, auth.userId)
        )
      )
      .limit(1);

    if (existingRma) {
      return ResponseWrapper.badRequest('Đơn hàng này đã có yêu cầu đổi/trả đang xử lý');
    }

    // 2. Generate unique RMA request code
    const code = `RMA-${Date.now().toString().slice(-8)}`;

    // 3. Execute insertion within atomic database transaction
    const requestId = await db.transaction(async (tx) => {
      const [result] = await tx.insert(returnExchangeRequests).values({
        requestCode: code,
        orderId: numericOrderId,
        userId: auth.userId,
        type,
        status: 'pending',
        reason: cleanReason,
        images: images ? JSON.stringify(images) : null,
      });

      const rId = (result as any).insertId;

      await tx.insert(returnExchangeItems).values(
        items.map((item: any) => ({
          requestId: rId,
          originalVariantId: Number(item.originalVariantId),
          quantity: Number(item.quantity) || 1,
          itemCondition: 'good',
        }))
      );

      return rId;
    });

    return ResponseWrapper.success(
      { id: requestId, requestCode: code },
      'Gửi yêu cầu đổi trả thành công',
      201
    );
  } catch (error: any) {
    console.error('Customer RMA Submission Error:', error);
    return ResponseWrapper.serverError('Lỗi khi gửi yêu cầu đổi/trả', error);
  }
}
