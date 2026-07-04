import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/auth';
import { db } from '@/lib/db/drizzle';
import { orders as ordersTable, transactions as transactionsTable } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { createMomoPayment, isMomoConfigured } from '@/lib/payment/momo';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { ResponseWrapper } from '@/lib/api/api-response';

/**
 * API Khởi tạo thanh toán qua ví điện tử MoMo.
 * Bao gồm: Xác thực quyền sở hữu đơn hàng, tạo bản ghi giao dịch và lấy URL thanh toán từ MoMo.
 * Áp dụng Rate Limit để ngăn chặn spam yêu cầu thanh toán.
 */
async function createMomoHandler(request: NextRequest) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return ResponseWrapper.unauthorized();
    }

    if (!isMomoConfigured()) {
      return ResponseWrapper.error(
        'MoMo chưa được cấu hình. Vui lòng chọn COD hoặc chuyển khoản ngân hàng.',
        503
      );
    }

    let body: { orderId?: string | number | null };
    try {
      body = (await request.json()) as { orderId?: string | number | null };
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    const orderIdValue = body.orderId;

    if (orderIdValue === undefined || orderIdValue === null || orderIdValue === '') {
      return ResponseWrapper.error('Missing required parameters', 400);
    }

    const orderId = typeof orderIdValue === 'number' ? orderIdValue : Number(orderIdValue);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return ResponseWrapper.error('Invalid orderId', 400);
    }

    // Verify order ownership and amount using server-side data
    const [order] = await db
      .select({
        id: ordersTable.id,
        total: ordersTable.total,
        status: ordersTable.status,
      })
      .from(ordersTable)
      .where(and(eq(ordersTable.id, orderId), eq(ordersTable.userId, auth.userId)))
      .limit(1);

    if (!order) {
      return ResponseWrapper.notFound('Order not found');
    }

    const orderStatus = order.status ?? '';
    if (!['pending', 'pending_payment_confirmation'].includes(orderStatus)) {
      return ResponseWrapper.error('Order is not in a payable state', 400);
    }

    const amountToPay = Number(order.total);
    if (Number.isNaN(amountToPay) || amountToPay <= 0) {
      return ResponseWrapper.error('Invalid order total', 400);
    }

    // Create transaction record with server-validated amount
    await db.insert(transactionsTable).values({
      orderId,
      userId: auth.userId,
      paymentProvider: 'momo',
      amount: String(amountToPay),
      status: 'pending',
    });

    const orderInfo = `Thanh TOAN Store don hang #${orderId} qua MoMo`;
    const result = await createMomoPayment(orderId, amountToPay, orderInfo);

    if (result && result.payUrl) {
      return ResponseWrapper.success({ payUrl: result.payUrl });
    } else {
      return ResponseWrapper.serverError('Failed to create Momo payment', result);
    }
  } catch (error) {
    console.error('Momo Create Payment Error:', error);
    return ResponseWrapper.serverError('Internal Server Error', error);
  }
}

export const POST = withRateLimit(createMomoHandler, {
  tag: 'payment',
  limit: 10,
  windowMs: 60 * 60 * 1000, // 10 payment attempts per hour
});
