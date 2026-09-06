import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { orders as ordersTable, orderItems, refunds, giftCardTransactions } from '@/lib/db/schema';
import { eq, and, gte, lte, sql, count, sum, desc, asc } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

const REVENUE_STATUS_FILTER = sql`${ordersTable.status} IN ('payment_received', 'confirmed', 'processing', 'shipped', 'delivered')`;

/**
 * API Báo cáo Tài chính Chi tiết (Financial Report).
 * Tạo báo cáo toàn diện theo khoảng thời gian:
 * - Doanh thu tổng / ròng
 * - Giá vốn hàng bán (COGS)
 * - Lợi nhuận gộp + Biên lợi nhuận
 * - Tổng chiết khấu (Voucher, Gift Card, Discount)
 * - Thuế VAT thu được
 * - Phí vận chuyển
 * - Hoàn tiền (Refunds)
 * - Phân tích theo ngày/tuần/tháng
 * - So sánh với kỳ trước (Period-over-Period)
 *
 * Bảo mật: Yêu cầu quyền `read:reports` hoặc Super Admin.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:reports');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem báo cáo tài chính');
    }

    const { searchParams } = new URL(request.url);
    const startDate =
      searchParams.get('start') ||
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = searchParams.get('end') || new Date().toISOString().split('T')[0];
    const groupBy = searchParams.get('group') || 'day'; // day, week, month

    // Xác định format nhóm
    let dateFormat = '%Y-%m-%d';
    if (groupBy === 'week') dateFormat = '%Y-W%v';
    if (groupBy === 'month') dateFormat = '%Y-%m';
    const topProductRevenueExpr = sql<number>`SUM(${orderItems.quantity} * ${orderItems.unitPrice})`;

    const startMs = new Date(startDate).getTime();
    const endMs = new Date(endDate).getTime();

    if (isNaN(startMs) || isNaN(endMs)) {
      return ResponseWrapper.error('Định dạng ngày tháng không hợp lệ (YYYY-MM-DD)', 400);
    }
    if (endMs < startMs) {
      return ResponseWrapper.error('Ngày kết thúc phải sau hoặc bằng ngày bắt đầu', 400);
    }

    const periodLength = endMs - startMs;
    const prevStart = new Date(startMs - periodLength).toISOString().split('T')[0];
    const prevEnd = new Date(startMs - 1).toISOString().split('T')[0];

    const [
      revenueByPeriod,
      financialSummary,
      refundSummary,
      discountBreakdown,
      prevPeriodSummary,
      orderStatusBreakdown,
      topRevenueProducts,
      paymentMethodBreakdown,
    ] = await Promise.all([
      // 1. Doanh thu theo ngày/tuần/tháng
      (() => {
        const periodExpr = sql<string>`DATE_FORMAT(${ordersTable.placedAt}, ${dateFormat})`;
        return db
          .select({
            period: periodExpr.as('period'),
            totalRevenue: sum(ordersTable.total),
            netRevenue: sql<number>`
              SUM(
                ${ordersTable.subtotal}
                - ${ordersTable.discount}
                - ${ordersTable.giftcardDiscount}
              )
            `,
            orderCount: count(ordersTable.id),
            avgOrderValue: sql<number>`AVG(${ordersTable.total})`,
            totalTax: sum(ordersTable.tax),
            totalShipping: sum(ordersTable.shippingFee),
          })
          .from(ordersTable)
          .where(
            and(
              gte(ordersTable.placedAt, sql`${startDate}`),
              lte(ordersTable.placedAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`),
              REVENUE_STATUS_FILTER
            )
          )
          .groupBy(periodExpr)
          .orderBy(asc(periodExpr));
      })(),

      // 2. Tổng hợp tài chính cho kỳ hiện tại
      db
        .select({
          grossRevenue: sum(ordersTable.total),
          subtotal: sum(ordersTable.subtotal),
          totalTax: sum(ordersTable.tax),
          totalDiscount: sum(ordersTable.discount),
          totalVoucherDiscount: sum(ordersTable.voucherDiscount),
          totalGiftcardDiscount: sum(ordersTable.giftcardDiscount),
          totalMembershipDiscount: sum(ordersTable.membershipDiscount),
          totalShipping: sum(ordersTable.shippingFee),
          orderCount: count(ordersTable.id),
          netRevenue: sql<number>`
            SUM(
              ${ordersTable.subtotal}
              - ${ordersTable.discount}
              - ${ordersTable.giftcardDiscount}
            )
          `,
          avgOrderValue: sql<number>`AVG(${ordersTable.total})`,
          deliveredCount: sql<number>`SUM(CASE WHEN ${ordersTable.status} = 'delivered' THEN 1 ELSE 0 END)`,
          deliveredRevenue: sql<number>`SUM(CASE WHEN ${ordersTable.status} = 'delivered' THEN ${ordersTable.total} ELSE 0 END)`,
        })
        .from(ordersTable)
        .where(
          and(
            gte(ordersTable.placedAt, sql`${startDate}`),
            lte(ordersTable.placedAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`),
            REVENUE_STATUS_FILTER
          )
        ),

      // 3. Tổng hoàn tiền
      db
        .select({
          totalRefunds: sum(refunds.amount),
          refundCount: count(refunds.id),
          approvedRefunds: sql<number>`SUM(CASE WHEN ${refunds.status} = 'completed' THEN ${refunds.amount} ELSE 0 END)`,
          approvedCount: sql<number>`SUM(CASE WHEN ${refunds.status} = 'completed' THEN 1 ELSE 0 END)`,
          pendingRefunds: sql<number>`SUM(CASE WHEN ${refunds.status} = 'pending' THEN ${refunds.amount} ELSE 0 END)`,
          pendingCount: sql<number>`SUM(CASE WHEN ${refunds.status} = 'pending' THEN 1 ELSE 0 END)`,
        })
        .from(refunds)
        .where(
          and(
            gte(refunds.createdAt, sql`${startDate}`),
            lte(refunds.createdAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`)
          )
        ),

      // 4. Phân tích chiết khấu chi tiết
      db
        .select({
          totalPromotionDiscount: sum(ordersTable.discount),
          totalVoucherDiscount: sum(ordersTable.voucherDiscount),
          totalGiftcardDiscount: sum(ordersTable.giftcardDiscount),
          totalMembershipDiscount: sum(ordersTable.membershipDiscount),
          totalAllDiscounts: sql<number>`
            SUM(
              ${ordersTable.discount}
              + ${ordersTable.giftcardDiscount}
            )
          `,
          ordersWithDiscount: sql<number>`
            SUM(
              CASE WHEN (
                ${ordersTable.discount}
                + ${ordersTable.giftcardDiscount}
              ) > 0 THEN 1 ELSE 0 END
            )
          `,
        })
        .from(ordersTable)
        .where(
          and(
            gte(ordersTable.placedAt, sql`${startDate}`),
            lte(ordersTable.placedAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`),
            REVENUE_STATUS_FILTER
          )
        ),

      // 5. Kỳ trước để so sánh
      db
        .select({
          grossRevenue: sum(ordersTable.total),
          orderCount: count(ordersTable.id),
          avgOrderValue: sql<number>`AVG(${ordersTable.total})`,
        })
        .from(ordersTable)
        .where(
          and(
            gte(ordersTable.placedAt, sql`${prevStart}`),
            lte(ordersTable.placedAt, sql`DATE_ADD(${prevEnd}, INTERVAL 1 DAY)`),
            REVENUE_STATUS_FILTER
          )
        ),

      // 6. Phân bổ theo trạng thái đơn hàng
      db
        .select({
          status: ordersTable.status,
          count: count(ordersTable.id),
          revenue: sum(ordersTable.total),
        })
        .from(ordersTable)
        .where(
          and(
            gte(ordersTable.placedAt, sql`${startDate}`),
            lte(ordersTable.placedAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`)
          )
        )
        .groupBy(ordersTable.status),

      // 7. Top sản phẩm theo doanh thu
      db
        .select({
          productId: orderItems.productId,
          productName: sql<string>`MAX(${orderItems.productName})`,
          totalQuantity: sum(orderItems.quantity),
          totalRevenue: topProductRevenueExpr,
          totalCost: sql<number>`SUM(${orderItems.quantity} * ${orderItems.costPrice})`,
          profit: sql<number>`SUM(${orderItems.quantity} * (${orderItems.unitPrice} - ${orderItems.costPrice}))`,
        })
        .from(orderItems)
        .innerJoin(ordersTable, eq(orderItems.orderId, ordersTable.id))
        .where(
          and(
            gte(ordersTable.placedAt, sql`${startDate}`),
            lte(ordersTable.placedAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`),
            eq(ordersTable.status, 'delivered')
          )
        )
        .groupBy(orderItems.productId)
        .orderBy(desc(topProductRevenueExpr))
        .limit(15),

      // 8. Phương thức thanh toán
      db
        .select({
          method: ordersTable.paymentMethod,
          count: count(ordersTable.id),
          revenue: sum(ordersTable.total),
        })
        .from(ordersTable)
        .where(
          and(
            gte(ordersTable.placedAt, sql`${startDate}`),
            lte(ordersTable.placedAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`),
            REVENUE_STATUS_FILTER
          )
        )
        .groupBy(ordersTable.paymentMethod),
    ]);

    // Tính COGS (Giá vốn hàng bán) cho đơn delivered
    const [cogsResult] = await db
      .select({
        totalCogs: sql<number>`SUM(${orderItems.quantity} * ${orderItems.costPrice})`,
      })
      .from(orderItems)
      .innerJoin(ordersTable, eq(orderItems.orderId, ordersTable.id))
      .where(
        and(
          gte(ordersTable.placedAt, sql`${startDate}`),
          lte(ordersTable.placedAt, sql`DATE_ADD(${endDate}, INTERVAL 1 DAY)`),
          eq(ordersTable.status, 'delivered')
        )
      );

    const fin = financialSummary[0];
    const ref = refundSummary[0];
    const disc = discountBreakdown[0];
    const prev = prevPeriodSummary[0];

    const currentRevenue = Number(fin?.grossRevenue) || 0;
    const prevRevenue = Number(prev?.grossRevenue) || 0;
    const revenueGrowth =
      prevRevenue > 0 ? ((currentRevenue - prevRevenue) / prevRevenue) * 100 : 0;

    const currentOrders = Number(fin?.orderCount) || 0;
    const prevOrders = Number(prev?.orderCount) || 0;
    const orderGrowth = prevOrders > 0 ? ((currentOrders - prevOrders) / prevOrders) * 100 : 0;

    const totalCogs = Number(cogsResult?.totalCogs) || 0;
    const deliveredRevenue = Number(fin?.deliveredRevenue) || 0;
    const grossProfit = deliveredRevenue - totalCogs;
    const grossMargin = deliveredRevenue > 0 ? (grossProfit / deliveredRevenue) * 100 : 0;

    return ResponseWrapper.success({
      // Thông tin kỳ báo cáo
      reportPeriod: {
        start: startDate,
        end: endDate,
        groupBy,
        previousPeriod: { start: prevStart, end: prevEnd },
      },

      // Tổng hợp tài chính
      summary: {
        grossRevenue: currentRevenue,
        subtotal: Number(fin?.subtotal) || 0,
        netRevenue: Number(fin?.netRevenue) || 0,
        totalCogs,
        grossProfit,
        grossMargin: Math.round(grossMargin * 100) / 100,
        totalOrders: currentOrders,
        avgOrderValue: Number(fin?.avgOrderValue) || 0,
        deliveredOrders: Number(fin?.deliveredCount) || 0,
        deliveredRevenue,
      },

      // So sánh với kỳ trước
      comparison: {
        revenueGrowth: Math.round(revenueGrowth * 100) / 100,
        orderGrowth: Math.round(orderGrowth * 100) / 100,
        prevRevenue,
        prevOrders,
        avgOrderGrowth:
          prevOrders > 0
            ? Math.round(
                ((Number(fin?.avgOrderValue || 0) - Number(prev?.avgOrderValue || 0)) /
                  Number(prev?.avgOrderValue || 1)) *
                  10000
              ) / 100
            : 0,
      },

      // Thuế & Vận chuyển
      taxAndShipping: {
        totalTax: Number(fin?.totalTax) || 0,
        totalShipping: Number(fin?.totalShipping) || 0,
      },

      // Chiết khấu chi tiết
      discounts: {
        promotionDiscount: Number(disc?.totalPromotionDiscount) || 0,
        voucherDiscount: Number(disc?.totalVoucherDiscount) || 0,
        giftcardDiscount: Number(disc?.totalGiftcardDiscount) || 0,
        membershipDiscount: Number(disc?.totalMembershipDiscount) || 0,
        totalDiscounts: Number(disc?.totalAllDiscounts) || 0,
        ordersWithDiscount: Number(disc?.ordersWithDiscount) || 0,
        discountRate:
          currentOrders > 0
            ? Math.round((Number(disc?.ordersWithDiscount || 0) / currentOrders) * 10000) / 100
            : 0,
      },

      // Hoàn tiền
      refunds: {
        totalRequested: Number(ref?.totalRefunds) || 0,
        requestCount: Number(ref?.refundCount) || 0,
        approved: Number(ref?.approvedRefunds) || 0,
        approvedCount: Number(ref?.approvedCount) || 0,
        pending: Number(ref?.pendingRefunds) || 0,
        pendingCount: Number(ref?.pendingCount) || 0,
        refundRate:
          currentOrders > 0
            ? Math.round((Number(ref?.refundCount || 0) / currentOrders) * 10000) / 100
            : 0,
      },

      // Doanh thu theo kỳ (chart data)
      revenueByPeriod: revenueByPeriod.map((r) => ({
        period: r.period,
        grossRevenue: Number(r.totalRevenue) || 0,
        netRevenue: Number(r.netRevenue) || 0,
        orders: Number(r.orderCount),
        avgOrder: Number(r.avgOrderValue) || 0,
        tax: Number(r.totalTax) || 0,
        shipping: Number(r.totalShipping) || 0,
      })),

      // Trạng thái đơn hàng
      ordersByStatus: orderStatusBreakdown.map((s) => ({
        status: s.status,
        count: Number(s.count),
        revenue: Number(s.revenue) || 0,
      })),

      // Top sản phẩm theo doanh thu
      topProducts: topRevenueProducts.map((p) => ({
        productId: p.productId,
        name: p.productName,
        quantity: Number(p.totalQuantity),
        revenue: Number(p.totalRevenue) || 0,
        cost: Number(p.totalCost) || 0,
        profit: Number(p.profit) || 0,
        margin:
          Number(p.totalRevenue) > 0
            ? Math.round((Number(p.profit) / Number(p.totalRevenue)) * 10000) / 100
            : 0,
      })),

      // Phương thức thanh toán
      paymentMethods: paymentMethodBreakdown.map((pm) => ({
        method: pm.method || 'Unknown',
        count: Number(pm.count),
        revenue: Number(pm.revenue) || 0,
      })),
    });
  } catch (error) {
    console.error('Financial Report Error:', error);
    return ResponseWrapper.serverError('Lỗi khi tạo báo cáo tài chính', error);
  }
}
