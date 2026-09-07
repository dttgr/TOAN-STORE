import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  users,
  orders as ordersTable,
  products,
  giftCards,
  dailyMetrics,
  orderItems,
  inventory,
  productVariants,
  productImages,
} from '@/lib/db/schema';
import { eq, and, ne, gte, sql, desc, asc, isNull, count, sum, avg, gt, lt } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { getSettings } from '@/lib/db/settings';
import { getCache, setCache } from '@/lib/redis/cache';
import { decrypt } from '@/lib/security/encryption';
import { maskEmail } from '@/lib/security/pii-mask';

export const dynamic = 'force-dynamic';

/**
 * API Tổng hợp Dữ liệu cho Dashboard Admin (Trang Quản Trị).
 * Chức năng:
 * - Thống kê cơ bản (Doanh thu, Đơn hàng, Sản phẩm, Người dùng).
 * - Phân tích doanh thu theo trạng thái và xu hướng (Trend).
 * - Chỉ số tài chính (VAT, Chiết khấu, Phí vận chuyển, Lợi nhuận).
 * - Cảnh báo tồn kho (Sắp hết hàng, Hết hàng).
 * - Thông tin khách hàng (Khách mới, Khách quay lại, Top khách hàng).
 * - So sánh doanh thu hôm nay vs hôm qua.
 */
export async function GET(request: NextRequest) {
  try {
    // Auth check
    const admin = await requirePermission(['read:dashboard', 'read:orders']);
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem dashboard');
    }
    const searchParams = new URL(request.url).searchParams;
    const rawDays = parseInt(searchParams.get('days') || '7', 10);
    const days = Math.min(Math.max(isNaN(rawDays) ? 7 : rawDays, 1), 365);

    const cacheKey = `admin:dashboard:${days}`;
    const cachedData = await getCache<any>(cacheKey);
    if (cachedData) {
      return ResponseWrapper.success(cachedData);
    }

    // Lấy ngưỡng cảnh báo tồn kho từ settings (mặc định 5)
    let lowStockThreshold = 5;
    try {
      const settings = await getSettings();
      lowStockThreshold = Number(settings.automation_low_stock_threshold || 5);
    } catch (_) {}

    const [
      basicCountStats,
      revenueByStatus,
      revenueTrend,
      financialStats,
      inventorySummary,
      lowStockProducts,
      newCustomersMonth,
      returningCustomersCount,
      topCustomers,
      recentOrders,
      topProducts,
      todayRevenue,
      yesterdayRevenue,
    ] = await Promise.all([
      // 1. Basic statistics
      db
        .select({
          totalUsers: sql<number>`(SELECT COUNT(*) FROM ${users})`,
          // Tổng số đơn hàng hợp lệ (không tính đơn hủy)
          totalOrders: sql<number>`(SELECT COUNT(*) FROM ${ordersTable} WHERE ${ordersTable.status} != 'cancelled')`,
          // Đơn hàng CẦN XỬ LÝ: pending, pending_payment_confirmation, confirmed, processing
          pendingOrdersCount: sql<number>`(SELECT COUNT(*) FROM ${ordersTable} WHERE ${ordersTable.status} IN ('pending', 'pending_payment_confirmation', 'confirmed', 'processing'))`,
          totalProducts: sql<number>`(SELECT COUNT(*) FROM ${products} WHERE ${products.isActive} = 1)`,
          totalRevenue: sql<number>`(SELECT COALESCE(SUM(${ordersTable.total}), 0) FROM ${ordersTable} WHERE ${ordersTable.status} IN ('payment_received', 'confirmed', 'processing', 'shipped', 'delivered'))`,
          averageOrderValue: sql<number>`(SELECT COALESCE(AVG(${ordersTable.total}), 0) FROM ${ordersTable} WHERE ${ordersTable.status} = 'delivered')`,
          activeGiftCards: sql<number>`(SELECT COUNT(*) FROM ${giftCards} WHERE ${giftCards.status} = 'active' AND ${giftCards.currentBalance} > 0)`,
        })
        .from(sql`dual`),

      // 2. Revenue by status
      db
        .select({
          status: ordersTable.status,
          count: count(ordersTable.id),
          revenue: sum(ordersTable.total),
        })
        .from(ordersTable)
        .where(
          sql`${ordersTable.status} IN ('payment_received', 'confirmed', 'processing', 'shipped', 'delivered')`
        )
        .groupBy(ordersTable.status),

      // 3. Revenue trend
      db
        .select({
          date: dailyMetrics.date,
          revenue: dailyMetrics.revenue,
          profit: dailyMetrics.netProfit,
          orderCount: dailyMetrics.ordersCount,
          pageviewsCount: dailyMetrics.pageviewsCount,
          visitorsCount: dailyMetrics.visitorsCount,
        })
        .from(dailyMetrics)
        .where(gte(dailyMetrics.date, sql`DATE_SUB(CURDATE(), INTERVAL ${days} DAY)`))
        .orderBy(asc(dailyMetrics.date)),

      // 4. Financial metrics
      db
        .select({
          totalVat: sum(ordersTable.tax),
          totalDiscounts: sql<number>`
            COALESCE(SUM(${ordersTable.discount}), 0)
            + COALESCE(SUM(${ordersTable.giftcardDiscount}), 0)
          `,
          totalShipping: sum(ordersTable.shippingFee),
          netRevenue: sql<number>`
            COALESCE(SUM(${ordersTable.subtotal}), 0)
            - COALESCE(SUM(${ordersTable.discount}), 0)
            - COALESCE(SUM(${ordersTable.giftcardDiscount}), 0)
          `,
          totalCost: sql<number>`(SELECT COALESCE(SUM(oi.${orderItems.costPrice} * oi.${orderItems.quantity}), 0) FROM ${orderItems} oi JOIN ${ordersTable} o ON oi.${orderItems.orderId} = o.${ordersTable.id} WHERE o.${ordersTable.status} = 'delivered')`,
        })
        .from(ordersTable)
        .where(eq(ordersTable.status, 'delivered')),

      // 5. Inventory alerts — dùng ngưỡng từ settings
      db
        .select({
          lowStockCount: sql<number>`(SELECT COUNT(DISTINCT pv.${productVariants.productId}) FROM ${productVariants} pv JOIN ${inventory} i ON pv.${productVariants.id} = i.${inventory.productVariantId} WHERE (i.${inventory.quantity} - i.${inventory.reserved}) > 0 AND (i.${inventory.quantity} - i.${inventory.reserved}) <= ${lowStockThreshold})`,
          outOfStockCount: sql<number>`(SELECT COUNT(DISTINCT pv.${productVariants.productId}) FROM ${productVariants} pv JOIN ${inventory} i ON pv.${productVariants.id} = i.${inventory.productVariantId} WHERE (i.${inventory.quantity} - i.${inventory.reserved}) <= 0)`,
        })
        .from(sql`dual`),

      // 6. Low stock products
      db
        .select({
          id: products.id,
          name: products.name,
          totalQuantity: sql<number>`SUM(${inventory.quantity} - ${inventory.reserved})`.as(
            'total_quantity'
          ),
          imageUrl: sql<string>`(SELECT ${productImages.url} FROM ${productImages} WHERE ${productImages.productId} = ${products.id} ORDER BY ${productImages.isMain} DESC, ${productImages.position} ASC LIMIT 1)`,
        })
        .from(inventory)
        .innerJoin(productVariants, eq(inventory.productVariantId, productVariants.id))
        .innerJoin(products, eq(productVariants.productId, products.id))
        .where(
          and(
            gte(sql`${inventory.quantity} - ${inventory.reserved}`, 0),
            sql`(${inventory.quantity} - ${inventory.reserved}) <= ${lowStockThreshold}`
          )
        )
        .groupBy(products.id, products.name)
        .orderBy(asc(sql`total_quantity`))
        .limit(5),

      // 7. Customer insights (New customers)
      db
        .select({ count: count() })
        .from(users)
        .where(gte(users.createdAt, sql`DATE_FORMAT(NOW(), '%Y-%m-01')`)),

      // 7b. Returning customers
      db
        .select({
          count: sql<number>`(SELECT COUNT(DISTINCT user_id) FROM orders WHERE user_id IN (SELECT user_id FROM orders GROUP BY user_id HAVING COUNT(*) > 1))`,
        })
        .from(sql`dual`),

      // 8. Top customers
      db
        .select({
          id: users.id,
          email: users.email,
          emailEncrypted: users.emailEncrypted,
          isEncrypted: users.isEncrypted,
          membershipTier: users.membershipTier,
          fullName: sql<string>`CONCAT(${users.firstName}, ' ', ${users.lastName})`,
          totalSpent: sum(ordersTable.total),
          orderCount: count(ordersTable.id),
        })
        .from(users)
        .innerJoin(ordersTable, eq(users.id, ordersTable.userId))
        .where(eq(ordersTable.status, 'delivered'))
        .groupBy(users.id)
        .orderBy(desc(sum(ordersTable.total)))
        .limit(5),

      // 9. Recent orders
      db
        .select({
          order: ordersTable,
          customerName: sql<string>`CONCAT(${users.firstName}, ' ', ${users.lastName})`,
          customerEmail: users.email,
          customerEmailEncrypted: users.emailEncrypted,
          customerIsEncrypted: users.isEncrypted,
        })
        .from(ordersTable)
        .leftJoin(users, eq(ordersTable.userId, users.id))
        .orderBy(desc(ordersTable.placedAt))
        .limit(10),

      // 10. Top selling products
      db
        .select({
          id: products.id,
          name: products.name,
          primary_image: sql<string>`(SELECT ${productImages.url} FROM ${productImages} WHERE ${productImages.productId} = ${products.id} ORDER BY ${productImages.isMain} DESC, ${productImages.position} ASC LIMIT 1)`,
          price: products.priceCache,
          sold: sum(orderItems.quantity),
        })
        .from(orderItems)
        .innerJoin(products, eq(orderItems.productId, products.id))
        .groupBy(products.id)
        .orderBy(desc(sum(orderItems.quantity)))
        .limit(10),

      // 11. Today Revenue (Sargable date range query using index)
      db
        .select({ revenue: sum(ordersTable.total) })
        .from(ordersTable)
        .where(
          and(
            gte(ordersTable.placedAt, sql`CURDATE()`),
            lt(ordersTable.placedAt, sql`DATE_ADD(CURDATE(), INTERVAL 1 DAY)`),
            sql`${ordersTable.status} IN ('payment_received', 'confirmed', 'processing', 'shipped', 'delivered')`
          )
        ),

      // 12. Yesterday Revenue (Sargable date range query using index)
      db
        .select({ revenue: sum(ordersTable.total) })
        .from(ordersTable)
        .where(
          and(
            gte(ordersTable.placedAt, sql`DATE_SUB(CURDATE(), INTERVAL 1 DAY)`),
            lt(ordersTable.placedAt, sql`CURDATE()`),
            sql`${ordersTable.status} IN ('payment_received', 'confirmed', 'processing', 'shipped', 'delivered')`
          )
        ),
    ]);

    const stats = basicCountStats[0];
    const fin = financialStats[0];
    const inv = inventorySummary[0];

    // Build continuous daily timeline for the requested 'days' period
    const metricMap = new Map<
      string,
      {
        revenue: number;
        profit: number;
        orderCount: number;
        pageviews: number;
        visitors: number;
      }
    >();

    for (const r of revenueTrend) {
      const dateVal = r.date as unknown as string | Date;
      const dateKey =
        typeof dateVal === 'string'
          ? dateVal.split('T')[0]
          : new Date(dateVal).toISOString().split('T')[0];
      metricMap.set(dateKey, {
        revenue: Number(r.revenue) || 0,
        profit: Number(r.profit) || 0,
        orderCount: Number(r.orderCount) || 0,
        pageviews: Number(r.pageviewsCount) || 0,
        visitors: Number(r.visitorsCount) || 0,
      });
    }

    const continuousTrend = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateKey = d.toISOString().split('T')[0];
      const existing = metricMap.get(dateKey);
      if (existing) {
        continuousTrend.push({
          date: dateKey,
          ...existing,
        });
      } else {
        continuousTrend.push({
          date: dateKey,
          revenue: 0,
          profit: 0,
          orderCount: 0,
          pageviews: 0,
          visitors: 0,
        });
      }
    }

    const result = {
      // Basic stats
      totalRevenue: Number(stats.totalRevenue) || 0,
      totalOrders: Number(stats.totalOrders) || 0,
      pendingOrdersCount: Number(stats.pendingOrdersCount) || 0,
      totalProducts: Number(stats.totalProducts) || 0,
      totalUsers: Number(stats.totalUsers) || 0,
      averageOrderValue: Number(stats.averageOrderValue) || 0,
      activeGiftCards: Number(stats.activeGiftCards) || 0,

      // Revenue by status
      revenueByStatus: revenueByStatus.map((r) => ({
        status: r.status,
        count: Number(r.count),
        revenue: Number(r.revenue) || 0,
      })),

      // Continuous Revenue & Traffic trend
      revenueTrend: continuousTrend,

      // Financial metrics
      totalVAT: Number(fin.totalVat) || 0,
      totalDiscounts: Number(fin.totalDiscounts) || 0,
      totalShipping: Number(fin.totalShipping) || 0,
      netRevenue: Number(fin.netRevenue) || 0,
      totalCost: Number(fin.totalCost) || 0,
      totalProfit: (Number(fin.netRevenue) || 0) - (Number(fin.totalCost) || 0),
      profitMargin:
        Number(fin.netRevenue) > 0
          ? ((Number(fin.netRevenue) - Number(fin.totalCost)) / Number(fin.netRevenue)) * 100
          : 0,

      // Inventory
      lowStockCount: Number(inv.lowStockCount) || 0,
      outOfStockCount: Number(inv.outOfStockCount) || 0,
      lowStockProducts: lowStockProducts.map((p) => ({
        id: p.id,
        name: p.name,
        quantity: Number(p.totalQuantity),
        image: p.imageUrl,
      })),

      // Customer insights
      newCustomersMonth: Number(newCustomersMonth[0].count) || 0,
      returningCustomers: Number(returningCustomersCount[0].count) || 0,
      topCustomers: topCustomers.map((c) => {
        const rawEmail = c.isEncrypted && c.emailEncrypted ? decrypt(c.emailEncrypted) : c.email;
        return {
          id: c.id,
          email: rawEmail ? maskEmail(rawEmail) : '',
          name: c.fullName,
          membershipTier: c.membershipTier,
          totalSpent: Number(c.totalSpent) || 0,
          orderCount: Number(c.orderCount),
        };
      }),

      // Today vs Yesterday
      todayRevenue: Number(todayRevenue[0]?.revenue) || 0,
      yesterdayRevenue: Number(yesterdayRevenue[0]?.revenue) || 0,

      // Existing data
      recentOrders: recentOrders.map((r) => {
        let resolvedEmail =
          r.customerIsEncrypted && r.customerEmailEncrypted
            ? decrypt(r.customerEmailEncrypted)
            : r.customerEmail && r.customerEmail !== '***'
              ? r.customerEmail
              : null;
        if (!resolvedEmail && r.order.shippingAddressSnapshot) {
          try {
            const snap =
              typeof r.order.shippingAddressSnapshot === 'string'
                ? JSON.parse(r.order.shippingAddressSnapshot)
                : r.order.shippingAddressSnapshot;
            if (snap?.email) resolvedEmail = decrypt(snap.email);
          } catch {}
        }
        const finalEmail = resolvedEmail || r.order.email;
        return {
          ...r.order,
          order_number: r.order.orderNumber,
          customer_name: r.customerName,
          customer_email: finalEmail ? maskEmail(finalEmail) : '',
        };
      }),
      topProducts: topProducts.map((p) => ({ ...p, sold: Number(p.sold) })),
    };

    await setCache(cacheKey, result, 120); // Cache in Redis for 2 minutes

    return ResponseWrapper.success(result);
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return ResponseWrapper.serverError('Internal server error', error);
  }
}
