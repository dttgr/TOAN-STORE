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
    if (order.status === 'pending' && order.paymentStatus === 'pending') {
      await db.transaction(async (tx) => {
        // 1. Update order status to cancelled
        await tx
          .update(orders)
          .set({
            status: 'cancelled',
            cancelledAt: new Date(),
            updatedAt: new Date(),
            notes: 'Hệ thống tự động hủy do quá thời gian hạn thanh toán.',
          })
          .where(eq(orders.id, orderId));

        // 2. Fetch line items
        const items = await tx
          .select({
            inventoryId: orderItems.inventoryId,
            quantity: orderItems.quantity,
          })
          .from(orderItems)
          .where(eq(orderItems.orderId, orderId));

        // 3. Release reserved inventory
        for (const item of items) {
          if (item.inventoryId) {
            await tx
              .update(inventory)
              .set({
                reserved: sql`GREATEST(0, ${inventory.reserved} - ${item.quantity})`,
                updatedAt: new Date(),
              })
              .where(eq(inventory.id, item.inventoryId));
          }
        }
      });

      console.log(`✅ Order #${orderNumber} automatically cancelled & reserved stock released.`);
      return { cancelled: true };
    }

    return { cancelled: false, reason: 'already_processed' };
  },
  {
    connection: redisConfiguration,
    concurrency: 5,
  }
);
