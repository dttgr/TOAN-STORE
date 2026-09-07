import { db } from '../drizzle';
import {
  orders,
  orderItems,
  giftCards,
  giftCardTransactions,
  couponUsage,
  vouchers,
  coupons,
  inventory,
  productVariants,
  products,
  productImages,
  categories,
  users,
  flashSaleItems,
  flashSales,
  pointTransactions,
  productColors,
  inventoryLogs,
} from '../schema';
import { eq, and, ne, sql, desc, lt, count, isNull } from 'drizzle-orm';
import { eventBus } from '@/lib/events/eventBus';
import { encrypt, decrypt, hashEmail, hashGiftCard } from '@/lib/security/encryption';
import { logger } from '@/lib/utils/logger';
import { isValidStatusTransition, getStockAction } from '@/lib/orders/order-logic';

/**
 * Helper to handle side effects when an order is cancelled or refunded
 */
async function refundOrderSideEffects(tx: any, orderNumber: string) {
  const [orderInfo] = await tx
    .select({
      id: orders.id,
      promotionCode: orders.promotionCode,
      userId: orders.userId,
      total: orders.total,
      status: orders.status,
    })
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  if (!orderInfo) return;
  const orderId = orderInfo.id;

  // 1. REFUND Gift Card if used
  const giftTransactions = await tx
    .select({ giftCardId: giftCardTransactions.giftCardId, amount: giftCardTransactions.amount })
    .from(giftCardTransactions)
    .where(
      and(
        eq(giftCardTransactions.orderId, orderId),
        eq(giftCardTransactions.transactionType, 'redeem')
      )
    );

  for (const trans of giftTransactions) {
    const [card] = await tx
      .select({ currentBalance: giftCards.currentBalance })
      .from(giftCards)
      .where(eq(giftCards.id, trans.giftCardId))
      .for('update');

    if (card) {
      const newBalance = Number(card.currentBalance) + Number(trans.amount);
      await tx
        .update(giftCards)
        .set({ currentBalance: String(newBalance), status: 'active' })
        .where(eq(giftCards.id, trans.giftCardId));

      await tx.insert(giftCardTransactions).values({
        giftCardId: trans.giftCardId,
        transactionType: 'refund',
        amount: trans.amount,
        balanceBefore: card.currentBalance,
        balanceAfter: String(newBalance),
        description: `Hoàn tiền đơn hàng ${orderNumber}`,
        orderId: orderId,
      });
    }
  }

  // 2. Reverse Coupon/Voucher Usage
  if (orderInfo.promotionCode) {
    // Try to delete from couponUsage
    await tx.delete(couponUsage).where(eq(couponUsage.orderId, orderId));

    // Also try to restore personal voucher if it was one
    await tx
      .update(vouchers)
      .set({ status: 'active', redeemedAt: null })
      .where(and(eq(vouchers.code, orderInfo.promotionCode), eq(vouchers.status, 'redeemed')));

    logger.info(
      `[Promotion] Reversed usage of ${orderInfo.promotionCode} for order ${orderNumber}`
    );
  }

  // 3. Reverse Loyalty Points if order was delivered
  if (orderInfo.status === 'delivered' && orderInfo.userId) {
    const totalAmount = parseFloat(orderInfo.total || '0');
    const pointsToDeduct = Math.floor(totalAmount / 1000);

    if (pointsToDeduct > 0) {
      const [user] = await tx
        .select({
          lifetimePoints: users.lifetimePoints,
          availablePoints: users.availablePoints,
          membershipTier: users.membershipTier,
          email: users.email,
          fullName: users.fullName,
          firstName: users.firstName,
          lastName: users.lastName,
        })
        .from(users)
        .where(eq(users.id, orderInfo.userId))
        .for('update');

      if (user) {
        const newLifetimePoints = Math.max(0, user.lifetimePoints - pointsToDeduct);
        const newAvailablePoints = Math.max(0, user.availablePoints - pointsToDeduct);

        // Recalculate tier (downgrade if needed)
        let newTier = 'bronze';
        if (newLifetimePoints >= 10000) newTier = 'platinum';
        else if (newLifetimePoints >= 5000) newTier = 'gold';
        else if (newLifetimePoints >= 1000) newTier = 'silver';

        const userUpdate: any = {
          lifetimePoints: newLifetimePoints,
          availablePoints: newAvailablePoints,
        };

        if (newTier !== user.membershipTier) {
          userUpdate.membershipTier = newTier;
          userUpdate.tierUpdatedAt = new Date();

          // Publish tier upgraded/downgraded event
          eventBus
            .publish('tier.upgraded', {
              userId: orderInfo.userId,
              email: user.email,
              fullName:
                user.fullName || `${user.firstName} ${user.lastName}`.trim() || 'Thành viên',
              oldTier: user.membershipTier,
              newTier,
              totalPoints: newLifetimePoints,
            })
            .catch(console.error);
        }

        await tx.update(users).set(userUpdate).where(eq(users.id, orderInfo.userId));

        // Log point deduction transaction
        await tx.insert(pointTransactions).values({
          userId: orderInfo.userId,
          points: -pointsToDeduct,
          type: 'refund',
          source: 'order',
          sourceId: orderNumber,
          balanceAfter: newAvailablePoints,
          description: `Thu hồi điểm thưởng từ đơn hàng hoàn trả #${orderNumber}`,
        });

        logger.info(
          `[Loyalty] Reversed ${pointsToDeduct} points for user ${orderInfo.userId} due to order refund/cancellation`
        );
      }
    }
  }

  // 4. Restore Flash Sale item quantitySold
  const fItems = await tx
    .select({
      flashSaleItemId: orderItems.flashSaleItemId,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  for (const fItem of fItems) {
    if (fItem.flashSaleItemId) {
      await tx
        .update(flashSaleItems)
        .set({
          quantitySold: sql`GREATEST(0, ${flashSaleItems.quantitySold} - ${fItem.quantity})`,
        })
        .where(eq(flashSaleItems.id, fItem.flashSaleItemId));

      logger.info(
        `[FlashSale] Restored ${fItem.quantity} slots for flash_sale_item #${fItem.flashSaleItemId} due to cancellation/refund of order #${orderNumber}`
      );
    }
  }
}

// Order functions
export async function createOrder(orderData: {
  userId?: number;
  orderNumber: string;
  totalAmount: number;
  shippingFee?: number;
  discount?: number;
  tax?: number;
  voucherCode?: string | null;
  voucherDiscount?: number;
  giftcardNumber?: string | null;
  giftcardDiscount?: number;
  membershipDiscount?: number;
  shippingAddress: any;
  phone: string;
  email: string;
  paymentMethod?: string;
  paymentStatus?: string;
  notes?: string;
  hasGiftWrapping?: boolean;
  giftWrapCost?: number;
  items: Array<{
    productId: number;
    productName: string;
    productImage: string;
    size: string;
    color?: string;
    quantity: number;
    price: number;
    productVariantId: number;
    sku?: string;
    costPrice?: number;
    flashSaleItemId?: number | null;
  }>;
}) {
  return await db.transaction(async (tx) => {
    const shippingFee = orderData.shippingFee || 0;
    const subtotal = orderData.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    // Automatic 10% VAT calculation if not provided by client, for financial consistency
    const taxValue = orderData.tax !== undefined ? orderData.tax : Math.round(subtotal * 0.1);

    const totalAmount = Math.max(
      0,
      subtotal +
        shippingFee +
        taxValue +
        (orderData.giftWrapCost || 0) -
        (orderData.discount || 0) -
        (orderData.giftcardDiscount || 0)
    );

    let shippingAddr: any = {};
    if (typeof orderData.shippingAddress === 'string') {
      try {
        shippingAddr = JSON.parse(orderData.shippingAddress);
      } catch (e) {
        shippingAddr = {
          address: orderData.shippingAddress,
          phone: orderData.phone,
          email: orderData.email,
        };
      }
    } else if (orderData.shippingAddress) {
      shippingAddr = orderData.shippingAddress;
    }

    const emailHash = hashEmail(shippingAddr.email || orderData.email);
    const snapshot = {
      ...shippingAddr,
      phone: encrypt(shippingAddr.phone || orderData.phone),
      email: encrypt(shippingAddr.email || orderData.email),
      address: encrypt(shippingAddr.address || ''),
    };

    const [orderResult] = await tx.insert(orders).values({
      userId: orderData.userId || null,
      orderNumber: orderData.orderNumber,
      subtotal: String(subtotal),
      total: String(totalAmount),
      status: 'pending',
      notes: orderData.notes || null,
      isEncrypted: 1,
      shippingAddressSnapshot: snapshot,
      phone: '***',
      email: '***',
      emailHash,
      shippingFee: String(shippingFee),
      tax: String(taxValue),
      promotionCode: orderData.voucherCode || null,
      voucherDiscount: String(orderData.voucherDiscount || 0),
      giftcardDiscount: String(orderData.giftcardDiscount || 0),
      membershipDiscount: String(orderData.membershipDiscount || 0),
      discount: String(orderData.discount || 0),
      hasGiftWrapping: orderData.hasGiftWrapping ? 1 : 0,
      giftWrapCost: String(orderData.giftWrapCost || 0),
      paymentMethod: orderData.paymentMethod || 'cod',
      paymentStatus:
        (orderData.paymentStatus as 'pending' | 'paid' | 'failed' | 'refunded') || 'pending',
      placedAt: new Date(),
    });

    const orderId = orderResult.insertId;

    // 2. Process Voucher/Coupon Usage (Atomic)
    if (orderData.voucherCode) {
      // Find coupon ID with lock to prevent race conditions
      const [coupon] = await tx
        .select({
          id: coupons.id,
          usageLimit: coupons.usageLimit,
          usageLimitPerUser: coupons.usageLimitPerUser,
        })
        .from(coupons)
        .where(eq(coupons.code, orderData.voucherCode))
        .for('update');

      if (coupon) {
        // Re-verify usage limit inside transaction
        if (coupon.usageLimit !== null) {
          const [usage] = await tx
            .select({ count: count() })
            .from(couponUsage)
            .where(eq(couponUsage.couponId, coupon.id));

          if (usage && Number(usage.count) >= coupon.usageLimit) {
            throw new Error(`Mã giảm giá ${orderData.voucherCode} đã hết lượt sử dụng`);
          }
        }

        // Re-verify per-user limit inside transaction
        if (coupon.usageLimitPerUser !== null && orderData.userId) {
          const [userUsage] = await tx
            .select({ count: count() })
            .from(couponUsage)
            .where(
              and(eq(couponUsage.couponId, coupon.id), eq(couponUsage.userId, orderData.userId))
            );

          if (userUsage && Number(userUsage.count) >= coupon.usageLimitPerUser) {
            throw new Error(`Bạn đã hết lượt sử dụng mã giảm giá này`);
          }
        }

        await tx.insert(couponUsage).values({
          couponId: coupon.id,
          userId: orderData.userId || null,
          orderId: orderId,
        });
      } else {
        // Handle personal vouchers with lock
        const [voucher] = await tx
          .select({ id: vouchers.id })
          .from(vouchers)
          .where(and(eq(vouchers.code, orderData.voucherCode), eq(vouchers.status, 'active')))
          .for('update');

        if (!voucher) {
          throw new Error('Mã giảm giá không hợp lệ hoặc đã được sử dụng');
        }

        // Redaction: Update personal voucher status to redeemed
        await tx
          .update(vouchers)
          .set({ status: 'redeemed', redeemedAt: new Date() })
          .where(eq(vouchers.id, voucher.id));
      }
    }

    // 3. Process Gift Card (Secure)
    if (orderData.giftcardNumber && orderData.giftcardDiscount && orderData.giftcardDiscount > 0) {
      const cardHash = hashGiftCard(orderData.giftcardNumber);
      const [card] = await tx
        .select({
          id: giftCards.id,
          currentBalance: giftCards.currentBalance,
          status: giftCards.status,
        })
        .from(giftCards)
        .where(eq(giftCards.cardNumberHash, cardHash))
        .for('update');

      if (card) {
        const newBalance = Number(card.currentBalance) - Number(orderData.giftcardDiscount);
        await tx
          .update(giftCards)
          .set({
            currentBalance: String(newBalance),
            status: newBalance <= 0 ? 'used' : 'active',
          })
          .where(eq(giftCards.id, card.id));

        await tx.insert(giftCardTransactions).values({
          giftCardId: card.id,
          transactionType: 'redeem',
          amount: String(orderData.giftcardDiscount),
          balanceBefore: card.currentBalance,
          balanceAfter: String(newBalance),
          description: `Thanh toán đơn ${orderData.orderNumber}`,
          orderId: orderId,
        });
      }
    }

    // 4. Create Order Items & stock reservation
    // [LOGIC-HIGH-01 FIX] Sắp xếp các mặt hàng theo productVariantId tăng dần để triệt tiêu Deadlock
    // Đảm bảo mọi giao dịch đồng thời đều khóa theo cùng 1 thứ tự đơn điệu trong InnoDB
    const sortedOrderItems = [...orderData.items].sort(
      (a, b) => a.productVariantId - b.productVariantId
    );

    for (const item of sortedOrderItems) {
      const variantId = item.productVariantId;
      const costPrice = item.costPrice || 0;

      const [stockItem] = await tx
        .select({ id: inventory.id, quantity: inventory.quantity })
        .from(inventory)
        .where(
          and(
            eq(inventory.productVariantId, variantId),
            sql`(${inventory.quantity} - ${inventory.reserved}) >= ${item.quantity}`
          )
        )
        .for('update');

      if (!stockItem) throw new Error(`Hết hàng: ${item.productName}`);

      await tx
        .update(inventory)
        .set({
          reserved: sql`${inventory.reserved} + ${item.quantity}`,
        })
        .where(
          and(
            eq(inventory.id, stockItem.id),
            sql`(${inventory.quantity} - ${inventory.reserved}) >= ${item.quantity}`
          )
        );

      // Broadcast Stock Update (Reserved stock reduces available stock)
      const [inv] = await tx
        .select({
          productId: productVariants.productId,
          size: productVariants.size,
          quantity: inventory.quantity,
          reserved: inventory.reserved,
        })
        .from(inventory)
        .innerJoin(productVariants, eq(inventory.productVariantId, productVariants.id))
        .where(eq(inventory.id, stockItem.id))
        .limit(1);

      if (inv) {
        eventBus
          .publish('inventory.adjusted', {
            productId: inv.productId,
            productVariantId: stockItem.id,
            newStock: inv.quantity - inv.reserved,
            size: inv.size,
          })
          .catch(() => {});
      }

      // Update Flash Sale Sold Count if applicable (Strictly enforced)
      if (item.flashSaleItemId) {
        // Find flash sale item with lock
        const [flashItem] = await tx
          .select({
            id: flashSaleItems.id,
            quantitySold: flashSaleItems.quantitySold,
            quantityLimit: flashSaleItems.quantityLimit,
            perUserLimit: flashSaleItems.perUserLimit,
            productId: flashSaleItems.productId,
            flashSaleId: flashSaleItems.flashSaleId,
          })
          .from(flashSaleItems)
          .where(eq(flashSaleItems.id, item.flashSaleItemId))
          .for('update');

        if (flashItem) {
          // 1. Verify global limit
          const newSold = Number(flashItem.quantitySold || 0) + item.quantity;
          if (flashItem.quantityLimit !== null && newSold > flashItem.quantityLimit) {
            throw new Error(`Sản phẩm ${item.productName} đã hết suất giảm giá Flash Sale`);
          }

          // 2. Verify per-user limit inside transaction
          if (orderData.userId && flashItem.perUserLimit !== null) {
            const [result] = await tx
              .select({
                totalBought: sql<number>`COALESCE(SUM(${orderItems.quantity}), 0)`,
              })
              .from(orderItems)
              .innerJoin(orders, eq(orderItems.orderId, orders.id))
              .where(
                and(
                  eq(orders.userId, orderData.userId),
                  sql`${orders.status} NOT IN ('cancelled', 'refunded')`,
                  eq(orderItems.productId, flashItem.productId),
                  sql`EXISTS (
                    SELECT 1 FROM flash_sales fs
                    WHERE fs.id = ${flashItem.flashSaleId}
                    AND ${orders.placedAt} BETWEEN fs.start_time AND fs.end_time
                  )`
                )
              );

            const alreadyBought = Number(result?.totalBought || 0);
            if (alreadyBought + item.quantity > flashItem.perUserLimit) {
              throw new Error(
                `Bạn đã vượt quá giới hạn mua sản phẩm Flash Sale này (Đã mua: ${alreadyBought}, Giới hạn: ${flashItem.perUserLimit})`
              );
            }
          } else if (!orderData.userId && flashItem.perUserLimit !== null) {
            // For guests, check if quantity in this order exceeds limit
            if (item.quantity > flashItem.perUserLimit) {
              throw new Error(
                `Sản phẩm này giới hạn tối đa ${flashItem.perUserLimit} sản phẩm Flash Sale mỗi đơn hàng đối với khách vãng lai.`
              );
            }
          }

          await tx
            .update(flashSaleItems)
            .set({ quantitySold: newSold })
            .where(eq(flashSaleItems.id, item.flashSaleItemId));
        }
      }

      await tx.insert(orderItems).values({
        orderId,
        productId: item.productId,
        productVariantId: variantId,
        inventoryId: stockItem.id,
        productName: item.productName,
        sku: item.sku || null,
        size: item.size,
        color: item.color || null,
        quantity: item.quantity,
        unitPrice: String(item.price),
        costPrice: String(costPrice),
        totalPrice: String(item.price * item.quantity),
        flashSaleItemId: item.flashSaleItemId || null,
      });
    }

    eventBus
      .publish('order.created', { orderId, orderNumber: orderData.orderNumber })
      .catch(() => {});

    return orderId;
  });
}

export async function getOrdersByUserId(userId: number, page: number = 1, limit: number = 20) {
  const offset = (page - 1) * limit;
  const safeLimit = Math.min(limit, 100);

  const items = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      subtotal: orders.subtotal,
      total: orders.total,
      placedAt: orders.placedAt,
      itemCount: count(orderItems.id),
      previewImage: sql<string>`(SELECT url FROM ${productImages} pi 
                                JOIN ${orderItems} oi2 ON pi.product_id = oi2.product_id 
                                WHERE oi2.order_id = ${orders.id} AND pi.is_main = 1 
                                LIMIT 1)`,
    })
    .from(orders)
    .leftJoin(orderItems, eq(orders.id, orderItems.orderId))
    .where(eq(orders.userId, userId))
    .groupBy(orders.id)
    .orderBy(desc(orders.placedAt))
    .limit(safeLimit)
    .offset(offset);

  const [countResult] = await db
    .select({ total: count() })
    .from(orders)
    .where(eq(orders.userId, userId));

  return {
    items,
    total: countResult?.total || 0,
    page,
    limit: safeLimit,
  };
}

export async function getOrderByNumber(orderNumber: string) {
  return await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
}

export async function getOrderById(id: number) {
  const [order] = await db
    .select({
      id: orders.id,
      order_number: orders.orderNumber,
      user_id: orders.userId,
      status: orders.status,
      total: orders.total,
      subtotal: orders.subtotal,
      shipping_fee: orders.shippingFee,
      discount: orders.discount,
      promotion_code: orders.promotionCode,
      promotion_type: orders.promotionType,
      voucher_discount: orders.voucherDiscount,
      giftcard_discount: orders.giftcardDiscount,
      tax: orders.tax,
      currency: orders.currency,
      shipping_address_snapshot: orders.shippingAddressSnapshot,
      placed_at: orders.placedAt,
      created_at: orders.createdAt,
      updated_at: orders.updatedAt,
      payment_method: orders.paymentMethod,
      payment_status: orders.paymentStatus,
      tracking_number: orders.trackingNumber,
      carrier: orders.carrier,
      shipped_at: orders.shippedAt,
      delivered_at: orders.deliveredAt,
      payment_confirmed_at: orders.paymentConfirmedAt,
      cancelled_at: orders.cancelledAt,
      notes: orders.notes,
      is_encrypted: orders.isEncrypted,
      phone: orders.phone,
      email: orders.email,
      email_hash: orders.emailHash,
      customer_name: users.fullName,
      customer_email: users.email,
      customer_email_encrypted: users.emailEncrypted,
      customer_is_encrypted: users.isEncrypted,
    })
    .from(orders)
    .leftJoin(users, eq(orders.userId, users.id))
    .where(eq(orders.id, id))
    .limit(1);

  if (!order) return null;

  // Trích xuất thông tin giao hàng từ snapshot
  let deliveryInfo: any = {};
  if (order.shipping_address_snapshot) {
    try {
      const snapshot =
        typeof order.shipping_address_snapshot === 'string'
          ? JSON.parse(order.shipping_address_snapshot)
          : order.shipping_address_snapshot;

      deliveryInfo = {
        delivery_name: snapshot.recipientName || snapshot.fullName || snapshot.name || '',
        delivery_phone: snapshot.phone ? decrypt(snapshot.phone) : snapshot.phoneNumber || '',
        delivery_address: snapshot.address
          ? decrypt(snapshot.address)
          : snapshot.addressLine
            ? decrypt(snapshot.addressLine)
            : snapshot.street || '',
        delivery_city: snapshot.city || '',
        delivery_district: snapshot.district || '',
        delivery_ward: snapshot.ward || '',
      };
    } catch (e) {
      console.error('Error parsing shipping snapshot:', e);
    }
  }

  // Lấy danh sách sản phẩm trong đơn hàng
  const items = await db
    .select({
      id: orderItems.id,
      product_id: orderItems.productId,
      product_variant_id: orderItems.productVariantId,
      product_name: orderItems.productName,
      sku: orderItems.sku,
      size: orderItems.size,
      color: sql<string>`COALESCE(${orderItems.color}, (SELECT pc.color_name FROM product_colors pc JOIN product_variants pv ON pc.id = pv.color_id WHERE pv.id = ${orderItems.productVariantId} LIMIT 1))`,
      quantity: orderItems.quantity,
      unit_price: orderItems.unitPrice,
      total_price: orderItems.totalPrice,
      created_at: orderItems.createdAt,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, id));

  // Decrypt customer email if needed
  const resolvedCustomerEmail =
    order.customer_is_encrypted && order.customer_email_encrypted
      ? (() => {
          try {
            return decrypt(order.customer_email_encrypted);
          } catch {
            return order.customer_email;
          }
        })()
      : order.customer_email;

  return {
    ...order,
    ...deliveryInfo,
    customer_email: resolvedCustomerEmail,
    items: items || [],
  };
}

/**
 * Update Order Status with Business Logic (Stock, Events, etc.)
 * Supports nested transactions via the optional 'existingTx' parameter to prevent deadlocks in IPN handlers.
 */
export async function updateOrderStatus(orderNumber: string, status: string, existingTx?: any) {
  const logic = async (tx: any) => {
    // 1. Get current order
    const [currentOrder] = await tx
      .select({ id: orders.id, status: orders.status, orderNumber: orders.orderNumber })
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .for('update');

    if (!currentOrder) throw new Error('Order not found');
    const oldStatus = currentOrder.status;

    // 2. Validate Transition
    if (!isValidStatusTransition(oldStatus || 'pending', status)) {
      throw new Error(`Invalid status transition from ${oldStatus} to ${status}`);
    }

    // 3. Determine Stock Action
    const stockAction = getStockAction(oldStatus || 'pending', status);

    if (stockAction !== 'none') {
      const items = await tx
        .select({ inventoryId: orderItems.inventoryId, quantity: orderItems.quantity })
        .from(orderItems)
        .where(eq(orderItems.orderId, currentOrder.id));

      for (const item of items) {
        if (item.inventoryId && stockAction === 'finalize') {
          // Trừ cả tồn kho thực tế và lượng giữ hàng
          await tx
            .update(inventory)
            .set({
              quantity: sql`GREATEST(0, ${inventory.quantity} - ${item.quantity})`,
              reserved: sql`GREATEST(0, ${inventory.reserved} - ${item.quantity})`,
            })
            .where(eq(inventory.id, item.inventoryId!));

          // Ghi log biến động kho: Xuất kho
          await tx.insert(inventoryLogs).values({
            inventoryId: item.inventoryId,
            adminId: null, // Được xử lý tự động khi đặt hàng thành công
            quantityChange: -item.quantity,
            reason: 'order_fulfilled',
            referenceId: String(currentOrder.id),
            notes: `Xuất kho hoàn tất giao dịch cho đơn hàng #${orderNumber}`,
          });
        } else if (item.inventoryId && stockAction === 'release_reservation') {
          // Hủy giữ hàng trước thanh toán: Chỉ giải phóng lượng giữ hàng (reserved)
          await tx
            .update(inventory)
            .set({
              reserved: sql`GREATEST(0, ${inventory.reserved} - ${item.quantity})`,
            })
            .where(eq(inventory.id, item.inventoryId!));
        } else if (item.inventoryId && stockAction === 'restore_stock') {
          // Hoàn kho khi đơn hàng đã thanh toán bị hủy/hoàn trả: Cộng lại quantity thực tế
          await tx
            .update(inventory)
            .set({
              quantity: sql`${inventory.quantity} + ${item.quantity}`,
            })
            .where(eq(inventory.id, item.inventoryId!));

          // Ghi log biến động kho: Hoàn kho
          await tx.insert(inventoryLogs).values({
            inventoryId: item.inventoryId,
            adminId: null,
            quantityChange: item.quantity,
            reason: 'order_cancelled',
            referenceId: String(currentOrder.id),
            notes: `Hoàn kho từ đơn hàng bị hủy/hoàn tiền #${orderNumber}`,
          });
        }

        // Broadcast Live Stock Update
        if (item.inventoryId) {
          const [inv] = await tx
            .select({
              productId: productVariants.productId,
              size: productVariants.size,
              quantity: inventory.quantity,
              reserved: inventory.reserved,
            })
            .from(inventory)
            .innerJoin(productVariants, eq(inventory.productVariantId, productVariants.id))
            .where(eq(inventory.id, item.inventoryId))
            .limit(1);

          if (inv) {
            eventBus
              .publish('inventory.adjusted', {
                productId: inv.productId,
                productVariantId: item.inventoryId,
                newStock: inv.quantity - inv.reserved,
                size: inv.size,
              })
              .catch(() => {});
          }
        }
      }
    }

    // 4. If status is refunded or cancelled, handle side effects (Gift Card & Promotions)
    if (status === 'refunded' || status === 'cancelled') {
      await refundOrderSideEffects(tx, orderNumber);
    }

    // 5. Update Status & Timestamps
    const updateData: any = { status };
    if (status === 'cancelled') {
      updateData.cancelledAt = new Date();
    } else if (status === 'payment_received') {
      updateData.paymentStatus = 'paid';
      updateData.paymentConfirmedAt = sql`COALESCE(${orders.paymentConfirmedAt}, NOW())`;
    } else if (['confirmed', 'processing'].includes(status)) {
      updateData.paymentConfirmedAt = sql`COALESCE(${orders.paymentConfirmedAt}, NOW())`;
    } else if (status === 'shipped') {
      updateData.shippedAt = sql`COALESCE(${orders.shippedAt}, NOW())`;
    } else if (status === 'delivered') {
      updateData.deliveredAt = sql`COALESCE(${orders.deliveredAt}, NOW())`;
      updateData.paymentStatus = 'paid';
      updateData.paymentConfirmedAt = sql`COALESCE(${orders.paymentConfirmedAt}, NOW())`;
    }

    await tx.update(orders).set(updateData).where(eq(orders.orderNumber, orderNumber));

    // New: If order is delivered, award points and check for tier upgrade
    if (status === 'delivered' && oldStatus !== 'delivered') {
      const orderData = await tx
        .select({ userId: orders.userId, total: orders.total })
        .from(orders)
        .where(eq(orders.orderNumber, orderNumber))
        .limit(1);

      const userId = orderData[0]?.userId;
      const totalAmount = parseFloat(orderData[0]?.total || '0');

      if (userId) {
        // 1 point per 1,000 VND spent
        const pointsEarned = Math.floor(totalAmount / 1000);

        if (pointsEarned > 0) {
          // Record point transaction
          const [user] = await tx
            .select({
              lifetimePoints: users.lifetimePoints,
              availablePoints: users.availablePoints,
              membershipTier: users.membershipTier,
              email: users.email,
              fullName: users.fullName,
              firstName: users.firstName,
              lastName: users.lastName,
            })
            .from(users)
            .where(eq(users.id, userId))
            .for('update');

          if (user) {
            const newLifetimePoints = user.lifetimePoints + pointsEarned;
            const newAvailablePoints = user.availablePoints + pointsEarned;

            // Determine new tier
            let newTier = user.membershipTier;
            if (newLifetimePoints >= 10000) newTier = 'platinum';
            else if (newLifetimePoints >= 5000) newTier = 'gold';
            else if (newLifetimePoints >= 1000) newTier = 'silver';

            // Update user
            const userUpdate: any = {
              lifetimePoints: newLifetimePoints,
              availablePoints: newAvailablePoints,
            };

            if (newTier !== user.membershipTier) {
              userUpdate.membershipTier = newTier;
              userUpdate.tierUpdatedAt = new Date();

              // Publish tier upgraded event
              eventBus
                .publish('tier.upgraded', {
                  userId,
                  email: user.email,
                  fullName:
                    user.fullName || `${user.firstName} ${user.lastName}`.trim() || 'Thành viên',
                  oldTier: user.membershipTier,
                  newTier,
                  totalPoints: newLifetimePoints,
                })
                .catch(console.error);
            }

            await tx.update(users).set(userUpdate).where(eq(users.id, userId));

            // Log point transaction
            await tx.insert(pointTransactions).values({
              userId,
              points: pointsEarned,
              type: 'earn',
              source: 'order',
              sourceId: orderNumber,
              balanceAfter: newAvailablePoints,
              description: `Tích điểm từ đơn hàng #${orderNumber}`,
            });
          }
        }
      }
    }

    // 6. Emit Event
    if (oldStatus !== status) {
      eventBus
        .publish('order.updated', {
          orderId: currentOrder.id,
          orderNumber,
          oldStatus,
          newStatus: status,
          timestamp: new Date(),
        })
        .catch(console.error);
    }

    return true;
  };

  if (existingTx) {
    return await logic(existingTx);
  }

  return await db.transaction(async (tx) => {
    return await logic(tx);
  });
}

/**
 * Cancel Order Logic (Wraps updateOrderStatus with specific checks)
 */
export async function cancelOrder(orderNumber: string, force: boolean = false) {
  const result = await getOrderByNumber(orderNumber);
  if (!result || result.length === 0) throw new Error('Order not found');
  const order = result[0];

  const currentStatus = order.status;

  if (!force) {
    // Regular users can only cancel pending orders
    if (currentStatus !== 'pending') {
      throw new Error('Only pending orders can be cancelled by user');
    }
  }

  return await updateOrderStatus(orderNumber, 'cancelled');
}

/**
 * Cron Job logic: Cancellations of "pending" orders that haven't been paid/confirmed
 * within the specified time window.
 */
export async function cleanupExpiredOrders(minutes: number = 30) {
  // 1. Find expired online-payment orders (EXCLUDE COD orders from 30-min auto-cancellation!)
  const expiredOrders = await db
    .select({ orderNumber: orders.orderNumber })
    .from(orders)
    .where(
      and(
        eq(orders.status, 'pending'),
        ne(orders.paymentMethod, 'cod'),
        lt(orders.placedAt, sql`DATE_SUB(NOW(), INTERVAL ${minutes} MINUTE)`)
      )
    );

  if (expiredOrders.length === 0) return 0;

  // 2. Cancel them using the standard logic to handle stock/events
  let count = 0;
  for (const order of expiredOrders) {
    try {
      await cancelOrder(order.orderNumber, true); // force = true to allow cancellation
      count++;
    } catch (e) {
      logger.error(e, `Failed to cleanup order ${order.orderNumber}:`);
    }
  }

  return count;
}

/**
 * Chatbot-specific order lookup.
 */
export async function getOrderStatusForChat(orderNumber: string, phone: string) {
  // 1. Get order by number
  const [order] = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      paymentStatus: orders.paymentStatus,
      paymentMethod: orders.paymentMethod,
      total: orders.total,
      placedAt: orders.placedAt,
      createdAt: orders.createdAt,
      shippingAddressSnapshot: orders.shippingAddressSnapshot,
    })
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  if (!order) return null;

  // Verify phone number against encrypted snapshot
  let orderPhone = '';

  if (order.shippingAddressSnapshot) {
    try {
      const snapshot =
        typeof order.shippingAddressSnapshot === 'string'
          ? JSON.parse(order.shippingAddressSnapshot)
          : order.shippingAddressSnapshot;
      if (snapshot.phone) {
        orderPhone = decrypt(snapshot.phone);
      }
    } catch (e) {
      console.error('[Chat] Failed to decrypt order phone for lookup:', e);
    }
  }

  // Normalize and compare (only numbers)
  const normalizedInputPhone = phone.replace(/\D/g, '');
  const normalizedOrderPhone = orderPhone.replace(/\D/g, '');

  if (!normalizedOrderPhone || normalizedInputPhone !== normalizedOrderPhone) {
    return null; // Phone doesn't match
  }

  // 3. Get Items
  const items = await db
    .select({
      name: orderItems.productName,
      size: orderItems.size,
      color: sql<string>`COALESCE(${orderItems.color}, (SELECT pc.color_name FROM product_colors pc JOIN product_variants pv ON pc.id = pv.color_id WHERE pv.id = ${orderItems.productVariantId} LIMIT 1))`,
      quantity: orderItems.quantity,
      price: orderItems.unitPrice,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  const finalDate = order.placedAt || order.createdAt;

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    order_number: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus || 'confirmed',
    payment_status: order.paymentStatus || 'confirmed',
    paymentMethod: order.paymentMethod || 'Thanh toán trực tuyến',
    payment_method: order.paymentMethod || 'Thanh toán trực tuyến',
    total: order.total,
    placedAt: finalDate,
    placed_at: finalDate,
    items: items.map((item) => ({
      name: item.name,
      size: item.size,
      quantity: item.quantity,
      price: item.price,
    })),
  };
}
