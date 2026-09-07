import { db } from '@/lib/db/drizzle';
import { orders, orderItems, productVariants, inventory } from '@/lib/db/schema';
import { eq, sql, and } from 'drizzle-orm';
import { withLock } from '@/lib/redis/lock';
import { eventBus } from '@/lib/events/eventBus';
import { logger } from '@/lib/utils/logger';
import { CreateOrderDomainInput, CreateOrderDomainOutput } from './order.types';

/**
 * Order Domain Service
 * Encapsulates core business logic for order processing, inventory locking, and domain events.
 */
export class OrderDomainService {
  /**
   * Process and create an order atomically with distributed locking
   */
  static async createOrder(input: CreateOrderDomainInput): Promise<CreateOrderDomainOutput> {
    const {
      userId,
      items,
      shippingAddress,
      phone,
      email,
      paymentMethod,
      notes,
      shippingFee = 0,
      voucherCode,
      voucherDiscount = 0,
    } = input;

    if (!items || items.length === 0) {
      throw new Error('Đơn hàng phải có ít nhất một sản phẩm');
    }

    // Wrap inventory deduction inside Redis Lock per variant to prevent overselling
    return await withLock(`order_create_${userId || email}`, 8000, 3, 200, async () => {
      let subtotal = 0;
      const validatedLineItems: Array<{
        productId: number;
        variantId: number;
        productName: string;
        size: string;
        quantity: number;
        price: number;
        total: number;
      }> = [];

      for (const item of items) {
        const variantId = item.variantId;
        if (!variantId) {
          throw new Error(`Sản phẩm ${item.productName || item.productId} thiếu thông tin variant`);
        }

        // Query variant & stock
        const [varRow] = await db
          .select({
            id: productVariants.id,
            productId: productVariants.productId,
            price: productVariants.price,
            size: productVariants.size,
            available: sql<number>`COALESCE(${inventory.quantity} - ${inventory.reserved}, 0)`,
          })
          .from(productVariants)
          .leftJoin(inventory, eq(productVariants.id, inventory.productVariantId))
          .where(eq(productVariants.id, variantId))
          .limit(1);

        if (!varRow) {
          throw new Error(`Phiên bản sản phẩm ID ${variantId} không tồn tại`);
        }

        if (Number(varRow.available) < item.quantity) {
          throw new Error(
            `Sản phẩm size ${varRow.size} không đủ số lượng tồn kho (Còn lại: ${varRow.available})`
          );
        }

        const price = Number(varRow.price);
        const itemTotal = price * item.quantity;
        subtotal += itemTotal;

        validatedLineItems.push({
          productId: varRow.productId,
          variantId: varRow.id,
          productName: item.productName || `Product #${varRow.productId}`,
          size: varRow.size || 'F',
          quantity: item.quantity,
          price,
          total: itemTotal,
        });
      }

      const totalDiscount = voucherDiscount;
      const finalTotal = Math.max(0, subtotal + shippingFee - totalDiscount);
      const orderNumber = `TS-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

      // Execute DB Insert inside transaction
      const orderId = await db.transaction(async (tx) => {
        const [inserted] = await tx.insert(orders).values({
          orderNumber,
          userId: userId ? Number(userId) : null,
          status: 'pending',
          paymentStatus: 'pending',
          paymentMethod,
          subtotal: subtotal.toString(),
          shippingFee: shippingFee.toString(),
          discount: totalDiscount.toString(),
          total: finalTotal.toString(),
          promotionCode: voucherCode || null,
          voucherDiscount: totalDiscount.toString(),
          shippingAddressSnapshot: JSON.stringify(shippingAddress),
          notes: notes || null,
          placedAt: new Date(),
        });

        const newId = (inserted as any).insertId;

        // Insert Order Items
        await tx.insert(orderItems).values(
          validatedLineItems.map((li) => ({
            orderId: newId,
            productId: li.productId,
            productVariantId: li.variantId,
            productName: li.productName,
            size: li.size,
            quantity: li.quantity,
            unitPrice: li.price.toString(),
            totalPrice: li.total.toString(),
          }))
        );

        // Reserve inventory (increment reserved, NOT decrement quantity yet)
        // Actual quantity deduction happens when order is confirmed/paid (state machine finalize)
        for (const li of validatedLineItems) {
          const [stockItem] = await tx
            .select({ id: inventory.id })
            .from(inventory)
            .where(
              and(
                eq(inventory.productVariantId, li.variantId),
                sql`(${inventory.quantity} - ${inventory.reserved}) >= ${li.quantity}`
              )
            )
            .for('update');

          if (!stockItem) {
            throw new Error(
              `Sản phẩm ${li.productName} (size ${li.size}) không đủ số lượng tồn kho`
            );
          }

          await tx
            .update(inventory)
            .set({
              reserved: sql`${inventory.reserved} + ${li.quantity}`,
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(inventory.id, stockItem.id),
                sql`(${inventory.quantity} - ${inventory.reserved}) >= ${li.quantity}`
              )
            );
        }

        return newId;
      });

      // Emit Async Domain Event via BullMQ EventBus
      try {
        await eventBus.publish('order.created', {
          orderId,
          orderNumber,
          totalAmount: finalTotal,
          email,
          shippingAddress,
          items: validatedLineItems,
        });
      } catch (evtErr) {
        logger.error({ err: evtErr }, '[OrderDomainService] Failed to publish order.created event');
      }

      return {
        orderId,
        orderNumber,
        total: finalTotal,
        subtotal,
        discount: totalDiscount,
        shippingFee,
        paymentMethod,
        status: 'pending',
      };
    });
  }
}
