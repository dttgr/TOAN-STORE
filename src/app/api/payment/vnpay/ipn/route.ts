import { NextRequest, NextResponse } from 'next/server';
import { verifyReturnUrl } from '@/lib/payment/vnpay';
import { db } from '@/lib/db/drizzle';
import { orders as ordersTable, transactions as transactionsTable } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { updateOrderStatus } from '@/lib/db/repositories/order';
import { withRateLimit } from '@/lib/api/with-rate-limit';

type LockingQuery<T> = {
  for: (strength: 'update') => Promise<T[]>;
};

/**
 * API Xử lý thông báo thanh toán tức thời (Instant Payment Notification - IPN).
 * đây là đầu cuối Server-to-Server từ VNPAY.
 * Luồng bảo mật tối đa:
 * 1. Verify Checksum: Chống giả mạo dữ liệu.
 * 2. Database Transaction: Đảm bảo tính nhất quán (Atomicity).
 * 3. Idempotency Check (FOR UPDATE): Chống việc xử lý trùng lặp giao dịch (Double spending).
 * 4. State Machine: Cập nhật trạng thái đơn hàng và kích hoạt log hậu cần.
 */
async function vnpayIpnHandler(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = Object.fromEntries(searchParams.entries());

  try {
    const verify = verifyReturnUrl(query);

    if (!verify) {
      return NextResponse.json({ RspCode: '97', Message: 'Checksum failed' });
    }

    const orderId = Number(verify.orderId);

    return await db.transaction(async (tx) => {
      // 1. Idempotency check with FOR UPDATE to lock the transaction record
      const existingTxQuery = tx
        .select({ status: transactionsTable.status, amount: transactionsTable.amount })
        .from(transactionsTable)
        .where(
          and(
            eq(transactionsTable.orderId, orderId),
            eq(transactionsTable.paymentProvider, 'vnpay')
          )
        ) as unknown as LockingQuery<{ status: string | null; amount: string | null }>;
      const [existingTx] = await existingTxQuery.for('update');

      if (!existingTx) {
        return NextResponse.json({ RspCode: '01', Message: 'Transaction not found' });
      }

      if (existingTx && (existingTx.status === 'success' || existingTx.status === 'failed')) {
        return NextResponse.json({ RspCode: '02', Message: 'Transaction already processed' });
      }

      // 2. Check Order exists
      const orderQuery = tx
        .select({
          id: ordersTable.id,
          orderNumber: ordersTable.orderNumber,
          status: ordersTable.status,
          total: ordersTable.total,
        })
        .from(ordersTable)
        .where(eq(ordersTable.id, orderId)) as unknown as LockingQuery<{
        id: number;
        orderNumber: string;
        status: string | null;
        total: string | null;
      }>;
      const [order] = await orderQuery.for('update');

      if (!order) {
        return NextResponse.json({ RspCode: '01', Message: 'Order not found' });
      }

      const paidAmount = Number(verify.amount);
      const orderTotal = Number(order.total);
      const transactionAmount = Number(existingTx.amount);
      if (
        Number.isNaN(paidAmount) ||
        Number.isNaN(orderTotal) ||
        Number.isNaN(transactionAmount) ||
        paidAmount <= 0 ||
        paidAmount !== orderTotal ||
        paidAmount !== transactionAmount
      ) {
        await tx
          .update(transactionsTable)
          .set({
            status: 'failed',
            responseData: query,
          })
          .where(
            and(
              eq(transactionsTable.orderId, orderId),
              eq(transactionsTable.paymentProvider, 'vnpay')
            )
          );

        return NextResponse.json({ RspCode: '04', Message: 'Invalid amount' });
      }

      if (verify.isSuccess) {
        // Update transaction record
        await tx
          .update(transactionsTable)
          .set({
            status: 'success',
            responseData: query,
          })
          .where(
            and(
              eq(transactionsTable.orderId, orderId),
              eq(transactionsTable.paymentProvider, 'vnpay')
            )
          );

        // Use State Machine to update order status
        if (['pending', 'pending_payment_confirmation'].includes(order.status || '')) {
          // Pass 'tx' to prevent deadlock (nested transaction on same connection)
          await updateOrderStatus(order.orderNumber, 'payment_received', tx);
        }

        await tx
          .update(ordersTable)
          .set({ paymentStatus: 'paid' })
          .where(eq(ordersTable.id, orderId));

        // Notify Telegram (Non-blocking)
        import('@/lib/utils/telegram')
          .then(({ notifyPaymentReceived }) => {
            notifyPaymentReceived({
              orderNumber: order.orderNumber,
              amount: paidAmount,
              gateway: 'VNPAY Gateway',
              transactionId: String(verify.transactionNo || query.vnp_TransactionNo || ''),
              content: String(query.vnp_OrderInfo || ''),
            }).catch(() => {});
          })
          .catch(() => {});
      } else {
        await tx
          .update(transactionsTable)
          .set({
            status: 'failed',
            responseData: query,
          })
          .where(
            and(
              eq(transactionsTable.orderId, orderId),
              eq(transactionsTable.paymentProvider, 'vnpay')
            )
          );

        await tx
          .update(ordersTable)
          .set({ paymentStatus: 'failed' })
          .where(eq(ordersTable.id, orderId));

        // [PERF-FIX] Immediately cancel order and release stock reservation
        // instead of waiting 30 min for the cron cleanup job.
        if (order && ['pending', 'pending_payment_confirmation'].includes(order.status || '')) {
          await updateOrderStatus(order.orderNumber, 'cancelled', tx);
        }
      }

      return NextResponse.json({ RspCode: '00', Message: 'Confirm Success' });
    });
  } catch (error) {
    console.error('VNPay IPN Error:', error);
    return NextResponse.json({ RspCode: '99', Message: 'Unknown error' });
  }
}

export const GET = withRateLimit(vnpayIpnHandler, {
  tag: 'payment',
  limit: 20,
  windowMs: 60 * 1000,
});
