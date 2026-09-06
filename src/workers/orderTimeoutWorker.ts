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

    const [order] = await db
      .select({
        id: orders.id,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
      })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      console.warn(`Order #${orderNumber} not found for timeout check.`);
      return { cancelled: false, reason: 'order_not_found' };
    }

    // Only cancel if order is still pending payment
    if (
      (order.status === 'pending' || order.status === 'pending_payment_confirmation') &&
      order.paymentStatus === 'pending'
    ) {
      try {
        const { cancelOrder } = await import('@/lib/db/repositories/order');
        await cancelOrder(orderNumber, true);
        console.log(
          `✅ Order #${orderNumber} automatically cancelled & stock/vouchers released via state machine.`
        );
        return { cancelled: true };
      } catch (err) {
        console.error(`❌ Failed to cancel timed-out Order #${orderNumber}:`, err);
        throw err;
      }
    }

    return { cancelled: false, reason: 'already_processed' };
  },
  {
    connection: redisConfiguration,
    concurrency: 5,
  }
);
