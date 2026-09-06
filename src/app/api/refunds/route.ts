import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db/drizzle';
import { orders as ordersTable, refundRequests } from '@/lib/db/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { verifyAuth } from '@/lib/auth/auth';
import {
  createRefundRequest,
  getRefundByOrder,
  getUserRefunds,
} from '@/lib/db/repositories/refund';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { isSafePublicUrl, stripHtmlTags } from '@/lib/security/sanitize';
import { notifyRMARequest } from '@/lib/utils/telegram';

const RefundCreateSchema = z.object({
  orderId: z.coerce.number().int().positive(),
  amount: z.number().positive('Số tiền hoàn phải lớn hơn 0'),
  reason: z.string().min(10, 'Lý do phải có ít nhất 10 ký tự').max(1000),
  images: z.array(z.string().url().max(2000)).max(5).optional(),
});

const REFUND_REASON_MAX_LENGTH = 1000;
const REFUND_IMAGES_MAX_COUNT = 5;

// GET: Get list of refunds for logged-in user
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return ResponseWrapper.unauthorized();
    }

    const refunds = await getUserRefunds(auth.userId);
    return ResponseWrapper.success({ refunds });
  } catch (error: any) {
    console.error('Get Refunds Error:', error);
    return ResponseWrapper.serverError('Không thể tải danh sách hoàn tiền', error);
  }
}

// POST: Create a new refund request
async function createRefundHandler(request: NextRequest) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return ResponseWrapper.unauthorized();
    }

    const body = await request.json();
    const parsed = RefundCreateSchema.safeParse(body);
    if (!parsed.success) {
      return ResponseWrapper.error(
        parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', '),
        400
      );
    }
    const {
      orderId: numericOrderId,
      amount: numericAmount,
      reason,
      images: rawImages,
    } = parsed.data;
    const cleanReason = stripHtmlTags(reason);

    // Validate image URLs via domain allowlist
    const parsedImages: string[] = [];
    if (rawImages) {
      for (const url of rawImages) {
        if (!isSafePublicUrl(url)) {
          return ResponseWrapper.error('Danh sách ảnh hoàn tiền chứa liên kết không hợp lệ', 400);
        }
        parsedImages.push(url);
      }
    }

    // 1. & 2. & 3. Process within transaction to prevent race conditions and double refunds
    const refundId = await db.transaction(async (tx) => {
      // Find Order in DB with lock
      const [order] = await tx
        .select({
          id: ordersTable.id,
          status: ordersTable.status,
          userId: ordersTable.userId,
          paymentStatus: ordersTable.paymentStatus,
          total: ordersTable.total,
        })
        .from(ordersTable)
        .where(eq(ordersTable.id, numericOrderId))
        .for('update');

      if (!order) {
        throw new Error('ORDER_NOT_FOUND');
      }

      if (order.userId !== auth.userId) {
        throw new Error('UNAUTHORIZED_ACCESS');
      }

      if (order.status !== 'delivered') {
        throw new Error('ORDER_NOT_DELIVERED');
      }
      if (order.paymentStatus !== 'paid') {
        throw new Error('ORDER_NOT_PAID');
      }
      if (numericAmount > Number(order.total)) {
        throw new Error('AMOUNT_TOO_HIGH');
      }

      // Check if refund already exists
      const [existingRefund] = await tx
        .select()
        .from(refundRequests)
        .where(
          and(
            eq(refundRequests.orderId, numericOrderId),
            inArray(refundRequests.status, ['pending', 'approved'])
          )
        )
        .limit(1);

      if (existingRefund) {
        throw new Error('REFUND_ALREADY_EXISTS');
      }

      // Create Refund Request
      const [result] = await tx.insert(refundRequests).values({
        userId: auth.userId,
        orderId: numericOrderId,
        amount: String(numericAmount),
        reason: cleanReason,
        images: JSON.stringify(parsedImages),
        status: 'pending',
      });

      return result.insertId;
    });

    // Notify Telegram Admin Bot asynchronously
    notifyRMARequest({
      requestCode: String(refundId),
      type: 'Hoàn tiền',
      customerName: auth.email || `User #${auth.userId}`,
      reason: cleanReason,
    }).catch((err) => console.error('[Refund API] Telegram notify error:', err));

    return ResponseWrapper.success({ refundId }, 'Gửi yêu cầu hoàn tiền thành công!');
  } catch (error: any) {
    if (error.message === 'ORDER_NOT_FOUND') {
      return ResponseWrapper.error('Order not found', 404);
    }
    if (error.message === 'UNAUTHORIZED_ACCESS') {
      return ResponseWrapper.forbidden('Unauthorized order access');
    }
    if (error.message === 'ORDER_NOT_DELIVERED') {
      return ResponseWrapper.error(
        'Chỉ đơn hàng đã giao thành công mới được yêu cầu hoàn tiền.',
        400
      );
    }
    if (error.message === 'ORDER_NOT_PAID') {
      return ResponseWrapper.error('Chỉ đơn hàng đã thanh toán mới được yêu cầu hoàn tiền.', 400);
    }
    if (error.message === 'AMOUNT_TOO_HIGH') {
      return ResponseWrapper.error('Số tiền hoàn không được vượt quá tổng tiền đơn hàng.', 400);
    }
    if (error.message === 'REFUND_ALREADY_EXISTS') {
      return ResponseWrapper.error(
        'Đơn hàng này đã có yêu cầu hoàn tiền đang xử lý hoặc đã hoàn thành.',
        400
      );
    }

    console.error('Create Refund Error:', error);
    return ResponseWrapper.serverError('Không thể tạo yêu cầu hoàn tiền', error);
  }
}

export const POST = withRateLimit(createRefundHandler, {
  tag: 'refund_create',
  limit: 5,
  windowMs: 60 * 60 * 1000,
});
