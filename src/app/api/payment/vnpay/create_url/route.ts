import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth/auth';
import { db } from '@/lib/db/drizzle';
import { orders as ordersTable, transactions as transactionsTable } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';
import { buildPaymentUrl, isVNPayConfigured } from '@/lib/payment/vnpay';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { getClientIp } from '@/lib/security/ip-utils';

/**
 * API Khởi tạo liên kết thanh toán VNPAY.
 */
async function createVNPayUrlHandler(request: NextRequest) {
  try {
    const auth = await verifyAuth();
    if (!auth) return ResponseWrapper.unauthorized();

    if (!isVNPayConfigured()) {
      return ResponseWrapper.error(
        'VNPAY chưa được cấu hình. Vui lòng chọn COD hoặc chuyển khoản ngân hàng.',
        503
      );
    }

    let body: {
      orderId?: string | number | null;
      amount?: string | number;
    };
    try {
      body = (await request.json()) as {
        orderId?: string | number | null;
        amount?: string | number;
      };
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    const { orderId, amount } = body;

    if (orderId === undefined || orderId === null || orderId === '') {
      return ResponseWrapper.error('Missing required parameters', 400);
    }

    const numericOrderId = Number(orderId);
    if (!Number.isInteger(numericOrderId) || numericOrderId <= 0) {
      return ResponseWrapper.error('Invalid orderId', 400);
    }

    // 1. Verify order ownership and payable status. Amount is trusted from server data only.
    const [order] = await db
      .select({ id: ordersTable.id, total: ordersTable.total, status: ordersTable.status })
      .from(ordersTable)
      .where(and(eq(ordersTable.id, numericOrderId), eq(ordersTable.userId, auth.userId)))
      .limit(1);

    if (!order) {
      return ResponseWrapper.error('Order not found', 404);
    }

    const orderStatus = order.status ?? '';
    if (!['pending', 'pending_payment_confirmation'].includes(orderStatus)) {
      return ResponseWrapper.error('Order is not in a payable state', 400);
    }

    const amountToPay = Number(order.total);
    if (Number.isNaN(amountToPay) || amountToPay <= 0) {
      return ResponseWrapper.error('Invalid order total', 400);
    }

    // Keep backward compatibility with current checkout client while rejecting tampering.
    if (amount !== undefined && Number(amount) !== amountToPay) {
      return ResponseWrapper.error('Payment amount mismatch', 400);
    }

    // 2. Create transaction record
    await db.insert(transactionsTable).values({
      orderId: numericOrderId,
      userId: auth.userId,
      paymentProvider: 'vnpay',
      amount: String(amountToPay),
      status: 'pending',
    });

    const ipAddr = await getClientIp(request);
    const paymentUrl = buildPaymentUrl(
      numericOrderId,
      amountToPay,
      `Thanh TOAN Store don hang #${numericOrderId}`,
      ipAddr
    );

    return ResponseWrapper.success({ paymentUrl });
  } catch (error) {
    console.error('VNPay Create URL Error:', error);
    return ResponseWrapper.serverError('Lỗi khởi tạo thanh toán', error);
  }
}

export const POST = withRateLimit(createVNPayUrlHandler, {
  tag: 'payment',
  limit: 10,
  windowMs: 60 * 60 * 1000, // 10 payment attempts per hour
});
