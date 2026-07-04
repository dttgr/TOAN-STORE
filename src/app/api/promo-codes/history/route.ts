import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  coupons as couponsTable,
  couponUsage,
  orders as ordersTable,
  vouchers as vouchersTable,
} from '@/lib/db/schema';
import { eq, and, sql, desc } from 'drizzle-orm';
import { verifyAuth, checkAdminAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

const PROMO_CODE_REGEX = /^[A-Z0-9_-]{3,50}$/;

function normalizePromoCode(value: string | null) {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return code && PROMO_CODE_REGEX.test(code) ? code : null;
}

/**
 * API Lấy lịch sử sử dụng mã giảm giá.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }

    const admin = await checkAdminAuth();
    const { searchParams } = new URL(req.url);

    const userId = admin
      ? searchParams.get('userId')
        ? Number(searchParams.get('userId'))
        : Number(session.userId)
      : Number(session.userId);
    const rawVoucherCode = searchParams.get('code');
    const voucherCode = normalizePromoCode(rawVoucherCode);

    if (rawVoucherCode && !voucherCode) {
      return ResponseWrapper.badRequest('Mã giảm giá không hợp lệ');
    }

    if (!userId && !voucherCode) {
      return ResponseWrapper.error('Cần userId hoặc voucher code', 400);
    }

    if (voucherCode && !admin) {
      return ResponseWrapper.forbidden();
    }

    let usageHistory: any[] = [];

    if (voucherCode) {
      const couponHistory = await db
        .select({
          id: couponUsage.id,
          userId: couponUsage.userId,
          orderId: couponUsage.orderId,
          orderNumber: ordersTable.orderNumber,
          usedAt: couponUsage.usedAt,
          code: couponsTable.code,
          description: couponsTable.description,
          discountType: couponsTable.discountType,
          discountValue: couponsTable.discountValue,
          usageLimit: couponsTable.usageLimit,
          discountAmount: ordersTable.voucherDiscount,
          orderTotal: ordersTable.total,
          type: sql<string>`'coupon'`,
        })
        .from(couponUsage)
        .innerJoin(couponsTable, eq(couponUsage.couponId, couponsTable.id))
        .leftJoin(ordersTable, eq(couponUsage.orderId, ordersTable.id))
        .where(eq(couponsTable.code, voucherCode))
        .orderBy(desc(couponUsage.usedAt));

      const voucherHistory = await db
        .select({
          id: ordersTable.id,
          userId: ordersTable.userId,
          orderId: ordersTable.id,
          orderNumber: ordersTable.orderNumber,
          usedAt: ordersTable.placedAt,
          code: ordersTable.promotionCode,
          description: vouchersTable.description,
          discountType: vouchersTable.discountType,
          discountValue: vouchersTable.value,
          usageLimit: vouchersTable.usageLimit,
          discountAmount: ordersTable.voucherDiscount,
          orderTotal: ordersTable.total,
          type: sql<string>`'voucher'`,
        })
        .from(ordersTable)
        .leftJoin(vouchersTable, eq(ordersTable.voucherId, vouchersTable.id))
        .where(
          and(eq(ordersTable.promotionCode, voucherCode), eq(ordersTable.promotionType, 'voucher'))
        )
        .orderBy(desc(ordersTable.placedAt));

      usageHistory = [...couponHistory, ...voucherHistory];
    } else if (userId) {
      const couponHistory = await db
        .select({
          id: couponUsage.id,
          userId: couponUsage.userId,
          orderId: couponUsage.orderId,
          orderNumber: ordersTable.orderNumber,
          usedAt: couponUsage.usedAt,
          code: couponsTable.code,
          description: couponsTable.description,
          discountType: couponsTable.discountType,
          discountValue: couponsTable.discountValue,
          discountAmount: ordersTable.voucherDiscount,
          orderTotal: ordersTable.total,
          type: sql<string>`'coupon'`,
        })
        .from(couponUsage)
        .innerJoin(couponsTable, eq(couponUsage.couponId, couponsTable.id))
        .leftJoin(ordersTable, eq(couponUsage.orderId, ordersTable.id))
        .where(eq(couponUsage.userId, userId))
        .orderBy(desc(couponUsage.usedAt));

      const voucherHistory = await db
        .select({
          id: ordersTable.id,
          userId: ordersTable.userId,
          orderId: ordersTable.id,
          orderNumber: ordersTable.orderNumber,
          usedAt: ordersTable.placedAt,
          code: ordersTable.promotionCode,
          description: vouchersTable.description,
          discountType: vouchersTable.discountType,
          discountValue: vouchersTable.value,
          discountAmount: ordersTable.voucherDiscount,
          orderTotal: ordersTable.total,
          type: sql<string>`'voucher'`,
        })
        .from(ordersTable)
        .leftJoin(vouchersTable, eq(ordersTable.voucherId, vouchersTable.id))
        .where(and(eq(ordersTable.userId, userId), eq(ordersTable.promotionType, 'voucher')))
        .orderBy(desc(ordersTable.placedAt));

      usageHistory = [...couponHistory, ...voucherHistory];
    }

    usageHistory.sort(
      (a, b) => new Date(b.usedAt || 0).getTime() - new Date(a.usedAt || 0).getTime()
    );

    let usageStats: any = null;
    if (voucherCode) {
      const [coupon] = await db
        .select({
          id: couponsTable.id,
          code: couponsTable.code,
          description: couponsTable.description,
          discountType: couponsTable.discountType,
          discountValue: couponsTable.discountValue,
          usageLimit: couponsTable.usageLimit,
          timesUsed: sql<number>`(SELECT COUNT(*) FROM ${couponUsage} WHERE coupon_id = ${couponsTable.id})`,
        })
        .from(couponsTable)
        .where(eq(couponsTable.code, voucherCode))
        .limit(1);

      if (coupon) {
        usageStats = {
          code: coupon.code,
          description: coupon.description,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          usageLimit: coupon.usageLimit,
          timesUsed: coupon.timesUsed,
          type: 'coupon',
        };
      } else {
        const [voucher] = await db
          .select({
            id: vouchersTable.id,
            code: vouchersTable.code,
            description: vouchersTable.description,
            discountType: vouchersTable.discountType,
            discountValue: vouchersTable.value,
            usageLimit: vouchersTable.usageLimit,
            timesUsed: sql<number>`(SELECT COUNT(*) FROM ${ordersTable} WHERE ${ordersTable.promotionCode} = ${voucherCode} AND ${ordersTable.promotionType} = 'voucher')`,
          })
          .from(vouchersTable)
          .where(eq(vouchersTable.code, voucherCode))
          .limit(1);

        if (voucher) {
          usageStats = {
            code: voucher.code,
            description: voucher.description,
            discountType: voucher.discountType,
            discountValue: voucher.discountValue,
            usageLimit: voucher.usageLimit,
            timesUsed: voucher.timesUsed,
            type: 'voucher',
          };
        }
      }
    }

    const calculateDiscountAmount = (item: any) => {
      if (item.discountAmount !== undefined && item.discountAmount !== null) {
        return Number(item.discountAmount) || 0;
      }
      if (!item.discountType || !item.discountValue) return 0;
      try {
        if (item.discountType === 'percent' && item.orderTotal) {
          const total = parseFloat(item.orderTotal.toString());
          const value = parseFloat(item.discountValue.toString());
          return Math.round((total * value) / 100);
        } else if (item.discountType === 'fixed') {
          return parseFloat(item.discountValue.toString());
        }
      } catch (err) {
        return 0;
      }
      return 0;
    };

    const result = {
      usageHistory: Array.isArray(usageHistory)
        ? usageHistory.map((u: any) => ({
            id: u?.id,
            userId: u?.userId,
            orderId: u?.orderId,
            orderNumber: u?.orderNumber,
            code: u?.code,
            description: u?.description,
            discountAmount: calculateDiscountAmount(u),
            usedAt: u?.usedAt,
            type: u?.type,
          }))
        : [],
      stats: usageStats,
    };

    return ResponseWrapper.success(result, 'Lấy lịch sử thành công');
  } catch (error) {
    console.error('List voucher history error debug:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}
