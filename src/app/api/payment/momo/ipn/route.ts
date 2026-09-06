import { NextRequest } from 'next/server';
import { verifyMomoSignature } from '@/lib/payment/momo';
import { db } from '@/lib/db/drizzle';
import { orders as ordersTable, transactions as transactionsTable } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { updateOrderStatus } from '@/lib/db/repositories/order';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

type LockingQuery<T> = {
  for: (strength: 'update') => Promise<T[]>;
};

/**
 * API Xử lý thông báo kết quả giao dịch từ MoMo (Instant Payment Notification).
 * Chức năng:
 * 1. Xác thực chữ ký (Signature) để đảm bảo dữ liệu đến từ MoMo.
 * 2. Kiểm tra Idempotency (Chống xử lý lặp) sử dụng SELECT FOR UPDATE.
 * 3. Cập nhật trạng thái Giao dịch và Đơn hàng đồng bộ trong Database Transaction.
 */
async function momoIpnHandler(request: NextRequest) {
  try {
    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    // Verify Signature
    const isValid = verifyMomoSignature(body);
    if (!isValid) {
      console.error('Momo IPN Signature Verification Failed');
      return ResponseWrapper.error('Invalid signature', 400);
    }

    const { orderId, resultCode } = body;
    const numericOrderId = Number(orderId);

    return await db.transaction(async (tx) => {
      // 1. Idempotency check with FOR UPDATE
      const existingTxQuery = tx
        .select({
          status: transactionsTable.status,
          amount: transactionsTable.amount,
        })
        .from(transactionsTable)
        .where(
          and(
            eq(transactionsTable.orderId, numericOrderId),
            eq(transactionsTable.paymentProvider, 'momo')
          )
        ) as unknown as LockingQuery<{ status: string | null; amount: string | null }>;
      const [existingTx] = await existingTxQuery.for('update');

      if (!existingTx) {
        return ResponseWrapper.error('Transaction not found', 404);
      }

      if (existingTx && (existingTx.status === 'success' || existingTx.status === 'failed')) {
        return ResponseWrapper.success(null, 'Transaction already processed');
      }

      // 2. Check Order
      const orderQuery = tx
        .select({
          id: ordersTable.id,
          orderNumber: ordersTable.orderNumber,
          status: ordersTable.status,
          total: ordersTable.total,
        })
        .from(ordersTable)
        .where(eq(ordersTable.id, numericOrderId)) as unknown as LockingQuery<{
        id: number;
        orderNumber: string;
        status: string | null;
        total: string | null;
      }>;
      const [order] = await orderQuery.for('update');

      if (!order) {
        return ResponseWrapper.notFound('Order not found');
      }

      const amountFromIpn = Number(body.amount);
      const orderTotal = Number(order.total);
      const transactionAmount = existingTx ? Number(existingTx.amount) : null;

      if (Number.isNaN(amountFromIpn) || amountFromIpn <= 0) {
        return ResponseWrapper.error('Invalid payment amount in IPN', 400);
      }

      if (Number.isNaN(orderTotal) || orderTotal <= 0) {
        return ResponseWrapper.error('Invalid order total', 400);
      }

      if (
        amountFromIpn !== orderTotal ||
        (transactionAmount !== null && amountFromIpn !== transactionAmount)
      ) {
        await tx
          .update(transactionsTable)
          .set({ status: 'failed', responseData: body })
          .where(
            and(
              eq(transactionsTable.orderId, numericOrderId),
              eq(transactionsTable.paymentProvider, 'momo')
            )
          );

        return ResponseWrapper.error('Payment amount mismatch', 400);
      }

      if (resultCode === 0) {
        // Success
        await tx
          .update(transactionsTable)
          .set({
            status: 'success',
            responseData: body,
          })
          .where(
            and(
              eq(transactionsTable.orderId, numericOrderId),
              eq(transactionsTable.paymentProvider, 'momo')
            )
          );

        // Use State Machine to update order status
        if (['pending', 'pending_payment_confirmation'].includes(order.status || '')) {
          // Pass 'tx' to prevent deadlock
          await updateOrderStatus(order.orderNumber, 'payment_received', tx);
        }

        await tx
          .update(ordersTable)
          .set({ paymentStatus: 'paid' })
          .where(eq(ordersTable.id, numericOrderId));

        // Notify Telegram (Non-blocking)
        import('@/lib/utils/telegram')
          .then(({ notifyPaymentReceived }) => {
            notifyPaymentReceived({
              orderNumber: order.orderNumber,
              amount: amountFromIpn,
              gateway: 'Ví MoMo',
              transactionId: String(body.transId || ''),
              content: String(body.orderInfo || ''),
            }).catch(() => {});
          })
          .catch(() => {});
      } else {
        // Failed
        await tx
          .update(transactionsTable)
          .set({
            status: 'failed',
            responseData: body,
          })
          .where(
            and(
              eq(transactionsTable.orderId, numericOrderId),
              eq(transactionsTable.paymentProvider, 'momo')
            )
          );

        await tx
          .update(ordersTable)
          .set({ paymentStatus: 'failed' })
          .where(eq(ordersTable.id, numericOrderId));

        // [PERF-FIX] Immediately cancel order and release stock reservation
        // instead of waiting 30 min for the cron cleanup job.
        if (order && ['pending', 'pending_payment_confirmation'].includes(order.status || '')) {
          await updateOrderStatus(order.orderNumber, 'cancelled', tx);
        }
      }

      return ResponseWrapper.success(null, 'IPN received');
    });
  } catch (error) {
    console.error('Momo IPN Error:', error);
    return ResponseWrapper.serverError('Internal Server Error', error);
  }
}

export const POST = withRateLimit(momoIpnHandler, {
  tag: 'payment',
  limit: 20,
  windowMs: 60 * 1000,
});
