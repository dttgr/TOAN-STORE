import { NextRequest } from 'next/server';
import { randomBytes } from 'crypto';
import { db } from '@/lib/db/drizzle';
import {
  users,
  vouchers as vouchersTable,
  notifications,
  adminActivityLogs,
  carts,
} from '@/lib/db/schema';
import { eq, and, lt, sql, lte, gt } from 'drizzle-orm';
import { getSettings } from '@/lib/db/settings';
import { sendTelegramMessage } from '@/lib/utils/telegram';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logger } from '@/lib/utils/logger';

/**
 * Automation Engine - Endpoint tập trung để thực thi các tác vụ định kỳ.
 * Tổng hợp tất cả các cron jobs rải rác trong hệ thống vào một nơi duy nhất.
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  const hasValidCronSecret = Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`;

  let adminUserId: number | null = null;
  if (!hasValidCronSecret) {
    const { requirePermission } = await import('@/lib/auth/auth');
    const admin = await requirePermission('write:automation');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thực thi tác vụ hệ thống');
    adminUserId = admin.userId;
  }

  const settings = await getSettings();
  const results: {
    orders_cancelled: number;
    reservations_cleaned: number | string;
    daily_report_sent: boolean;
    birthday_vouchers_sent: number;
    abandoned_carts_processed: number;
    points_cleaned: number | string;
    logs_cleaned: number | string;
    wishlist_alerts_sent: number;
    impressions_synced: number;
    monthly_digests_sent: number;
    customer_surveys_sent: number;
    wishlist_restocks_sent: number;
  } = {
    orders_cancelled: 0,
    reservations_cleaned: 0,
    daily_report_sent: false,
    birthday_vouchers_sent: 0,
    abandoned_carts_processed: 0,
    points_cleaned: 0,
    logs_cleaned: 0,
    wishlist_alerts_sent: 0,
    impressions_synced: 0,
    monthly_digests_sent: 0,
    customer_surveys_sent: 0,
    wishlist_restocks_sent: 0,
  };

  try {
    // 1. AUTO-CANCEL ORDERS & CLEANUP RESERVATIONS
    if (settings.automation_auto_cancel_orders_enabled) {
      const { cleanupExpiredOrders } = await import('@/lib/db/repositories/order');
      const hours = Number(settings.automation_auto_cancel_orders_hours || 24);
      results.orders_cancelled = await cleanupExpiredOrders(hours * 60);

      if (results.orders_cancelled > 0) {
        await sendTelegramMessage(
          `<b>[ AUTOMATION ]</b> Đã tự động hủy <b>${results.orders_cancelled}</b> đơn hàng quá hạn.`
        );
      }
    }

    if (settings.automation_cleanup_reservations_enabled) {
      const { cleanupExpiredReservations } = await import('@/lib/inventory/reservation');
      await cleanupExpiredReservations();
      results.reservations_cleaned = 'success';
    }

    // 2. DAILY SALES REPORT & METRICS AGGREGATION
    if (settings.automation_daily_sales_report_enabled) {
      const { aggregateDailyMetrics } = await import('@/lib/cron/revenue-aggregation');
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);

      const aggregation = await aggregateDailyMetrics(yesterday);
      results.daily_report_sent = aggregation.success;

      if (aggregation.success && aggregation.lastMetrics) {
        const m = aggregation.lastMetrics;
        const formatVND = (v: number | string) =>
          new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(v));

        const reportMsg = `
<b>[ BÁO CÁO DOANH THU NGÀY ]</b>
────────────────
<b>Ngày:</b> ${m.date.toLocaleDateString('vi-VN')}
<b>Doanh thu:</b> ${formatVND(m.revenue)}
<b>Lợi nhuận:</b> ${formatVND(m.netProfit)}
<b>Số đơn hàng:</b> ${m.ordersCount}
<b>Số khách hàng:</b> ${m.customersCount}
<b>Đơn đã hủy:</b> ${m.cancelledCount}
────────────────
<i>Dữ liệu được tổng hợp tự động từ hệ thống TOAN Store.</i>
        `.trim();
        await sendTelegramMessage(reportMsg);
      }
    }

    // 3. MARKETING AUTOMATION (Birthday Vouchers & Abandoned Carts)
    if (settings.automation_customer_birthday_voucher_enabled) {
      const today = new Date();
      const month = today.getMonth() + 1;
      const day = today.getDate();

      const birthdayUsers = await db
        .select()
        .from(users)
        .where(
          and(
            sql`MONTH(${users.dateOfBirth}) = ${month}`,
            sql`DAY(${users.dateOfBirth}) = ${day}`,
            eq(users.isActive, 1)
          )
        );

      for (const user of birthdayUsers) {
        // Anti-abuse: Kiểm tra xem tài khoản này đã được tặng Voucher sinh nhật trong năm hiện tại chưa
        const existingVoucher = await db
          .select({ id: vouchersTable.id })
          .from(vouchersTable)
          .where(
            and(
              eq(vouchersTable.recipientUserId, user.id),
              sql`YEAR(${vouchersTable.createdAt}) = YEAR(NOW())`,
              sql`${vouchersTable.code} LIKE ${`HB${user.id}_%`}`
            )
          )
          .limit(1);

        if (existingVoucher.length > 0) {
          // Đã tặng trong năm nay -> Bỏ qua không tặng thêm lần nữa
          continue;
        }

        // Create birthday voucher
        const voucherCode = `HB${user.id}_${randomBytes(4).toString('hex').toUpperCase()}`;
        await db.insert(vouchersTable).values({
          code: voucherCode,
          discountType: 'percent',
          value: '15',
          minOrderValue: '200000',
          status: 'active',
          recipientUserId: user.id,
          validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        });

        await db.insert(notifications).values({
          userId: user.id,
          title: 'Chúc mừng sinh nhật!',
          message: `TOAN Store tặng bạn mã giảm giá 15% cho đơn hàng từ 200k. Mã: ${voucherCode}`,
          type: 'promotion',
        });
        results.birthday_vouchers_sent++;
      }
    }

    if (settings.automation_abandoned_cart_enabled) {
      // Re-use abandoned cart logic discovered in api/cron/abandoned-cart
      const { sendAbandonedCartEmail } = await import('@/lib/mail/email-templates');
      const { cartItems, products } = await import('@/lib/db/schema');

      const abandonedCarts = await db
        .select({
          cartId: carts.id,
          email: users.email,
          emailEncrypted: users.emailEncrypted,
          isEncrypted: users.isEncrypted,
          firstName: users.firstName,
          itemCount: sql<number>`COUNT(${cartItems.id})`.as('item_count'),
          cartTotal: sql<number>`SUM(${cartItems.quantity} * ${cartItems.price})`.as('cart_total'),
          productNames: sql<string>`GROUP_CONCAT(${products.name} SEPARATOR ', ')`.as(
            'product_names'
          ),
        })
        .from(carts)
        .innerJoin(cartItems, eq(cartItems.cartId, carts.id))
        .innerJoin(users, eq(users.id, carts.userId))
        .innerJoin(products, eq(products.id, cartItems.productId))
        .where(
          and(
            lt(carts.updatedAt, sql`DATE_SUB(NOW(), INTERVAL 24 HOUR)`),
            gt(carts.updatedAt, sql`DATE_SUB(NOW(), INTERVAL 72 HOUR)`),
            eq(users.isActive, 1),
            eq(carts.abandonedEmailSent, 0)
          )
        )
        .groupBy(carts.id, users.email, users.emailEncrypted, users.isEncrypted, users.firstName)
        .having(sql`item_count > 0`)
        .limit(20);

      const { decrypt } = await import('@/lib/security/encryption');
      for (const cart of abandonedCarts) {
        const cartEmail =
          cart.isEncrypted && cart.emailEncrypted ? decrypt(cart.emailEncrypted) : cart.email;
        if (cartEmail) {
          await sendAbandonedCartEmail(
            cartEmail,
            cart.firstName || 'bạn',
            Number(cart.itemCount),
            Number(cart.cartTotal),
            cart.productNames || ''
          );

          await db.update(carts).set({ abandonedEmailSent: 1 }).where(eq(carts.id, cart.cartId));

          results.abandoned_carts_processed++;
        }
      }
    }

    // 4. MARKETING - Wishlist price drop alerts
    if (settings.automation_wishlist_alerts_enabled) {
      const { getWishlistItemsWithPriceDrop } = await import('@/lib/db/repositories/wishlist');
      const { sendWishlistSaleEmail } = await import('@/lib/mail/email-templates');

      const items = await getWishlistItemsWithPriceDrop();
      if (items && items.length > 0) {
        let sentCount = 0;
        const emailPromises = items.map(async (item) => {
          if (item.email) {
            await sendWishlistSaleEmail(
              item.email,
              item.first_name || 'Bạn',
              item.product_name,
              parseFloat(item.price_when_added),
              parseFloat(item.current_price),
              item.product_id
            );
            sentCount++;
          }
        });
        await Promise.allSettled(emailPromises);
        results.wishlist_alerts_sent = sentCount;
      }
    }

    // 5. SYSTEM CLEANUP (Points, Impressions & Logs)
    if (settings.automation_cleanup_points_enabled) {
      const { cleanupExpiredPoints } = await import('@/lib/db/repositories/points');
      results.points_cleaned = await cleanupExpiredPoints();
    }

    if (settings.automation_sync_impressions_enabled) {
      const { redis } = await import('@/lib/redis/redis');
      const { banners: bannersTable } = await import('@/lib/db/schema');

      const impressions = await redis.hgetall('banners:impressions');
      const keys = Object.keys(impressions);
      if (keys.length > 0) {
        const syncedItems: Array<{ id: number; count: number; idStr: string }> = [];
        for (const idStr of keys) {
          const id = parseInt(idStr);
          const count = parseInt(impressions[idStr]);
          if (!isNaN(id) && !isNaN(count) && count > 0) {
            syncedItems.push({ id, count, idStr });
          }
        }
        if (syncedItems.length > 0) {
          await db.transaction(async (tx) => {
            for (const item of syncedItems) {
              await tx
                .update(bannersTable)
                .set({ impressionCount: sql`${bannersTable.impressionCount} + ${item.count}` })
                .where(eq(bannersTable.id, item.id));
            }
          });
          const pipeline = redis.pipeline();
          for (const item of syncedItems) {
            pipeline.hincrby('banners:impressions', item.idStr, -item.count);
          }
          await pipeline.exec();
          results.impressions_synced = syncedItems.length;
        }
      }
    }

    if (settings.automation_cleanup_logs_enabled) {
      const days = Number(settings.automation_cleanup_logs_days || 90);
      const daysAgo = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const cleanupResult = await db
        .delete(adminActivityLogs)
        .where(lte(adminActivityLogs.createdAt, daysAgo));
      results.logs_cleaned = (cleanupResult as { affectedRows?: number }).affectedRows || 0;
    }

    // 6. VIP MEMBERSHIP DIGESTS
    if (settings.automation_monthly_digest_enabled) {
      const { sendMonthlyDigestEmail } = await import('@/lib/mail/email-templates');
      const { users: usersTable, orders: ordersTable } = await import('@/lib/db/schema');
      const { eq, and, isNull, sql, gt } = await import('drizzle-orm');
      const { decrypt } = await import('@/lib/security/encryption');

      const currentMonthStr = new Date().toISOString().slice(0, 7); // e.g. "2026-06"

      const activeUsers = await db
        .select({
          id: usersTable.id,
          email: usersTable.email,
          emailEncrypted: usersTable.emailEncrypted,
          isEncrypted: usersTable.isEncrypted,
          fullName: usersTable.fullName,
          membershipTier: usersTable.membershipTier,
          availablePoints: usersTable.availablePoints,
          meta: usersTable.meta,
        })
        .from(usersTable)
        .where(
          and(
            eq(usersTable.isActive, 1),
            isNull(usersTable.deletedAt),
            sql`${usersTable.membershipTier} IN ('silver', 'gold', 'platinum')`
          )
        );

      const allSavings = await db
        .select({
          userId: ordersTable.userId,
          totalSaved: sql<number>`SUM(CAST(${ordersTable.voucherDiscount} AS DECIMAL(15,2)) + CAST(${ordersTable.giftcardDiscount} AS DECIMAL(15,2)))`,
        })
        .from(ordersTable)
        .where(
          and(
            gt(ordersTable.placedAt, sql`DATE_SUB(NOW(), INTERVAL 30 DAY)`),
            isNull(ordersTable.cancelledAt)
          )
        )
        .groupBy(ordersTable.userId);

      const savingsMap = new Map<number, number>();
      allSavings.forEach((s) => {
        if (s.userId) savingsMap.set(s.userId, Number(s.totalSaved || 0));
      });

      for (const user of activeUsers) {
        let metaObj: any = {};
        if (user.meta) {
          try {
            metaObj = typeof user.meta === 'string' ? JSON.parse(user.meta) : user.meta;
          } catch (e) {}
        }

        if (metaObj?.last_monthly_digest === currentMonthStr) {
          continue; // Already sent this month
        }

        const moneySaved = savingsMap.get(user.id) || 0;
        const pointsNearExpiry =
          (user.availablePoints || 0) > 1000 ? Math.floor((user.availablePoints || 0) * 0.1) : 0;

        const targetEmail =
          user.isEncrypted && user.emailEncrypted ? decrypt(user.emailEncrypted) : user.email;

        if (targetEmail && targetEmail !== '***' && targetEmail.includes('@')) {
          const success = await sendMonthlyDigestEmail(
            targetEmail,
            user.fullName || 'Quý hội viên',
            user.membershipTier || 'silver',
            user.availablePoints || 0,
            moneySaved,
            pointsNearExpiry
          );

          if (success) {
            metaObj = { ...metaObj, last_monthly_digest: currentMonthStr };
            await db.update(usersTable).set({ meta: metaObj }).where(eq(usersTable.id, user.id));
            results.monthly_digests_sent++;
          }
        }
      }
    }

    // 7. CUSTOMER SATISFACTION SURVEYS
    if (settings.automation_customer_survey_enabled) {
      const { sendCustomerSurveyEmail } = await import('@/lib/mail/email-templates');
      const { orders: ordersTable, users: usersTable } = await import('@/lib/db/schema');
      const { eq, and, sql, lt, gt } = await import('drizzle-orm');
      const { decrypt } = await import('@/lib/security/encryption');

      const surveyOrders = await db
        .select({
          id: ordersTable.id,
          orderNumber: ordersTable.orderNumber,
          orderEmail: ordersTable.email,
          shippingAddressSnapshot: ordersTable.shippingAddressSnapshot,
          userEmail: usersTable.email,
          userEmailEncrypted: usersTable.emailEncrypted,
          userIsEncrypted: usersTable.isEncrypted,
          customerName: usersTable.fullName,
        })
        .from(ordersTable)
        .leftJoin(usersTable, eq(ordersTable.userId, usersTable.id))
        .where(
          and(
            eq(ordersTable.status, 'delivered'),
            lt(ordersTable.deliveredAt, sql`DATE_SUB(NOW(), INTERVAL 3 DAY)`),
            gt(ordersTable.deliveredAt, sql`DATE_SUB(NOW(), INTERVAL 10 DAY)`),
            eq(ordersTable.surveySent, 0)
          )
        )
        .limit(20);

      for (const order of surveyOrders) {
        let recipientEmail = '';
        if (order.userIsEncrypted && order.userEmailEncrypted) {
          recipientEmail = decrypt(order.userEmailEncrypted);
        } else if (order.userEmail && order.userEmail !== '***') {
          recipientEmail = order.userEmail;
        } else if (order.shippingAddressSnapshot) {
          try {
            const snap =
              typeof order.shippingAddressSnapshot === 'string'
                ? JSON.parse(order.shippingAddressSnapshot)
                : order.shippingAddressSnapshot;
            if (snap.emailEncrypted) {
              recipientEmail = decrypt(snap.emailEncrypted);
            } else if (snap.email && snap.email !== '***') {
              recipientEmail = snap.email;
            }
          } catch (e) {}
        }

        if (!recipientEmail || recipientEmail === '***' || !recipientEmail.includes('@')) {
          // Mark surveySent = 1 so invalid/unresolvable emails don't block the queue
          await db.update(ordersTable).set({ surveySent: 1 }).where(eq(ordersTable.id, order.id));
          continue;
        }

        const success = await sendCustomerSurveyEmail(
          recipientEmail,
          order.customerName || 'Quý khách',
          order.orderNumber
        );

        if (success) {
          await db.update(ordersTable).set({ surveySent: 1 }).where(eq(ordersTable.id, order.id));
          results.customer_surveys_sent++;
        }
      }
    }

    // 8. WISHLIST RESTOCK ALERTS
    if (settings.automation_wishlist_restock_enabled) {
      const { sendWishlistRestockEmail } = await import('@/lib/mail/email-templates');
      const {
        wishlistItems,
        wishlists,
        users: usersTable,
        products,
        inventory,
        productVariants,
        notifications: notificationsTable,
      } = await import('@/lib/db/schema');
      const { eq, and, sql, isNull } = await import('drizzle-orm');

      const restockedItems = await db
        .select({
          userId: wishlists.userId,
          email: usersTable.email,
          firstName: usersTable.firstName,
          productId: products.id,
          productName: products.name,
        })
        .from(wishlistItems)
        .innerJoin(wishlists, eq(wishlistItems.wishlistId, wishlists.id))
        .innerJoin(usersTable, eq(usersTable.id, wishlists.userId))
        .innerJoin(products, eq(products.id, wishlistItems.productId))
        .where(
          and(
            eq(usersTable.isActive, 1),
            isNull(usersTable.deletedAt),
            sql`EXISTS (
              SELECT 1 FROM ${inventory} inv
              INNER JOIN ${productVariants} pv ON inv.product_variant_id = pv.id
              WHERE pv.product_id = ${products.id} AND inv.quantity > 0
            )`
          )
        )
        .limit(50);

      for (const item of restockedItems) {
        const notifLink = `/products/${item.productId}`;
        const [existingNotif] = await db
          .select({ id: notificationsTable.id })
          .from(notificationsTable)
          .where(
            and(
              eq(notificationsTable.userId, item.userId),
              eq(notificationsTable.type, 'wishlist_restock'),
              eq(notificationsTable.linkUrl, notifLink)
            )
          )
          .limit(1);

        if (!existingNotif) {
          let emailSent = false;
          if (item.email) {
            emailSent = await sendWishlistRestockEmail(
              item.email,
              item.firstName || 'bạn',
              item.productName,
              item.productId
            );
          }
          await db.insert(notificationsTable).values({
            userId: item.userId,
            title: 'Sản phẩm yêu thích có hàng lại!',
            message: `Sản phẩm ${item.productName} trong danh sách yêu thích của bạn đã có hàng trở lại.`,
            type: 'wishlist_restock',
            linkUrl: notifLink,
          });
          results.wishlist_restocks_sent++;
        }
      }
    }

    if (adminUserId) {
      const { logAdminAction } = await import('@/lib/db/repositories/audit');
      await logAdminAction(
        adminUserId,
        'RUN_AUTOMATION_TASKS',
        'automation',
        null,
        null,
        results,
        request
      );
    }

    return ResponseWrapper.success(results, 'Toàn bộ tác vụ tự động hóa đã được thực thi');
  } catch (error) {
    logger.error(error, 'Automation Engine Orchestration Error');
    return ResponseWrapper.serverError('Lỗi khi điều phối các tác vụ tự động');
  }
}
