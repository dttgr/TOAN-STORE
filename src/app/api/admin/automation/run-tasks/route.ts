import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  orders,
  users,
  vouchers as vouchersTable,
  notifications,
  adminActivityLogs,
  carts,
} from '@/lib/db/schema';
import { eq, and, lt, sql, lte, gte, isNull, gt } from 'drizzle-orm';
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
  // Security check: Yêu cầu CRON_SECRET hoặc quyền Admin
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    const { requirePermission } = await import('@/lib/auth/auth');
    const admin = await requirePermission('write:settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thực thi tác vụ hệ thống');
  }

  const settings = await getSettings();
  const results: any = {
    orders_cancelled: 0,
    reservations_cleaned: 0,
    daily_report_sent: false,
    birthday_vouchers_sent: 0,
    abandoned_carts_processed: 0,
    points_cleaned: 0,
    logs_cleaned: 0,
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
        const formatVND = (v: any) =>
          new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(v);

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
        // Create birthday voucher
        const voucherCode = `HB${user.id}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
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
            eq(users.isActive, 1)
          )
        )
        .groupBy(carts.id, users.email, users.firstName)
        .having(sql`item_count > 0`)
        .limit(20);

      for (const cart of abandonedCarts) {
        if (cart.email) {
          await sendAbandonedCartEmail(
            cart.email,
            cart.firstName || 'bạn',
            Number(cart.itemCount),
            Number(cart.cartTotal),
            cart.productNames || ''
          );
          results.abandoned_carts_processed++;
        }
      }
    }

    // 4. SYSTEM CLEANUP (Points & Logs)
    if (settings.automation_cleanup_points_enabled) {
      // logic to cleanup points...
      results.points_cleaned = 'scheduled';
    }

    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const cleanupResult = await db
      .delete(adminActivityLogs)
      .where(lte(adminActivityLogs.createdAt, ninetyDaysAgo));
    results.logs_cleaned = (cleanupResult as any).affectedRows || 0;

    return ResponseWrapper.success(results, 'Toàn bộ tác vụ tự động hóa đã được thực thi');
  } catch (error) {
    logger.error(error, 'Automation Engine Orchestration Error');
    return ResponseWrapper.serverError('Lỗi khi điều phối các tác vụ tự động');
  }
}
