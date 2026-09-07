import { Worker, Job } from 'bullmq';
import redisConfiguration from '@/lib/redis/redis';
import { db } from '@/lib/db/drizzle';
import { orders, orderItems, inventory } from '@/lib/db/schema';
import { eq, and, sql, lt } from 'drizzle-orm';

export interface OrderTimeoutJobData {
  orderId: number;
  orderNumber: string;
}

/**
 * Worker to automatically cancel unpaid timed-out orders and restore reserved inventory.
 */
export const orderTimeoutWorker = new Worker<OrderTimeoutJobData>(
  'order-timeout-queue',
  async (job: Job<OrderTimeoutJobData>) => {
    const { orderId, orderNumber } = job.data;
    console.log(`⏰ Processing Order Timeout check for Order #${orderNumber} (ID: ${orderId})`);

    // Sử dụng Database Transaction có Row Lock để chống Race Condition với Webhook thanh toán
    try {
      const isCancelled = await db.transaction(async (tx) => {
        const [order] = await tx
          .select({
            id: orders.id,
            status: orders.status,
            paymentStatus: orders.paymentStatus,
          })
          .from(orders)
          .where(eq(orders.id, orderId))
          .for('update');

        if (!order) {
          console.warn(`Order #${orderNumber} not found for timeout check.`);
          return false;
        }

        // Chỉ hủy nếu trạng thái vẫn đang chờ thanh toán
        if (
          (order.status === 'pending' || order.status === 'pending_payment_confirmation') &&
          order.paymentStatus === 'pending'
        ) {
          const { cancelOrder } = await import('@/lib/db/repositories/order');
          await cancelOrder(orderNumber, true);
          console.log(
            `✅ Order #${orderNumber} automatically cancelled & stock/vouchers released via state machine.`
          );
          return true;
        }

        return false;
      });

      return { cancelled: isCancelled, reason: isCancelled ? undefined : 'already_processed' };
    } catch (err) {
      console.error(`❌ Failed to process timed-out Order #${orderNumber}:`, err);
      throw err;
    }
  },
  {
    connection: redisConfiguration,
    concurrency: 5,
  }
);
