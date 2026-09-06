import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  vouchers as vouchersTable,
  coupons as couponsTable,
  users as usersTable,
} from '@/lib/db/schema';
import { eq, and, isNull, desc, or, lte, gte, sql } from 'drizzle-orm';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export interface AvailableVoucherItem {
  id: number;
  code: string;
  type: 'personal' | 'public';
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount?: number | null;
  description: string;
  validUntil: string | null;
  applicableTier?: string | null;
  isEligible: boolean;
  ineligibleReason?: string;
  potentialDiscount: number;
}

export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuth();
    const userId = auth?.userId ? Number(auth.userId) : null;
    const { searchParams } = new URL(request.url);
    const subtotal = Math.max(parseFloat(searchParams.get('subtotal') || '0'), 0);

    let userTier = 'bronze';
    if (userId) {
      const [u] = await db
        .select({ membershipTier: usersTable.membershipTier })
        .from(usersTable)
        .where(eq(usersTable.id, userId))
        .limit(1);
      if (u?.membershipTier) {
        userTier = u.membershipTier;
      }
    }

    const TIER_RANK: Record<string, number> = {
      bronze: 0,
      silver: 1,
      gold: 2,
      platinum: 3,
    };

    const userRank = TIER_RANK[userTier] || 0;

    // 1. Fetch Personal Vouchers for logged-in user
    let personalVouchers: AvailableVoucherItem[] = [];
    if (userId) {
      const rawVouchers = await db
        .select({
          id: vouchersTable.id,
          code: vouchersTable.code,
          value: vouchersTable.value,
          discountType: vouchersTable.discountType,
          description: vouchersTable.description,
          minOrderValue: vouchersTable.minOrderValue,
          validUntil: vouchersTable.validUntil,
          applicableTier: vouchersTable.applicableTier,
        })
        .from(vouchersTable)
        .where(
          and(
            eq(vouchersTable.recipientUserId, userId),
            eq(vouchersTable.status, 'active'),
            sql`(${vouchersTable.validFrom} IS NULL OR ${vouchersTable.validFrom} <= NOW())`,
            sql`(${vouchersTable.validUntil} IS NULL OR ${vouchersTable.validUntil} > NOW())`,
            isNull(vouchersTable.deletedAt)
          )
        )
        .orderBy(desc(vouchersTable.createdAt));

      personalVouchers = rawVouchers.map((v) => {
        const val = parseFloat(v.value || '0');
        const minOrder = parseFloat(v.minOrderValue || '0');
        const reqRank = TIER_RANK[v.applicableTier || 'bronze'] || 0;
        const meetsTier = userRank >= reqRank;
        const meetsMinOrder = subtotal <= 0 || subtotal >= minOrder;

        let isEligible = meetsTier && meetsMinOrder;
        let ineligibleReason = '';
        if (!meetsTier) {
          ineligibleReason = `Yêu cầu hạng ${v.applicableTier?.toUpperCase()}`;
        } else if (!meetsMinOrder) {
          ineligibleReason = `Đơn tối thiểu ${minOrder.toLocaleString('vi-VN')} ₫`;
        }

        let potentialDiscount = 0;
        if (subtotal > 0) {
          if (v.discountType === 'percent') {
            potentialDiscount = Math.round((subtotal * val) / 100);
          } else {
            potentialDiscount = Math.min(val, subtotal);
          }
        } else {
          potentialDiscount = v.discountType === 'fixed' ? val : 0;
        }

        return {
          id: v.id,
          code: v.code,
          type: 'personal' as const,
          discountType: (v.discountType as 'percent' | 'fixed') || 'fixed',
          discountValue: val,
          minOrderValue: minOrder,
          description:
            v.description ||
            (v.discountType === 'percent'
              ? `Giảm ${val}%`
              : `Giảm ${val.toLocaleString('vi-VN')} ₫`),
          validUntil: v.validUntil ? new Date(v.validUntil).toISOString() : null,
          applicableTier: v.applicableTier,
          isEligible,
          ineligibleReason,
          potentialDiscount,
        };
      });
    }

    // 2. Fetch Public Store Coupons
    const now = new Date();
    const rawCoupons = await db
      .select({
        id: couponsTable.id,
        code: couponsTable.code,
        description: couponsTable.description,
        discountType: couponsTable.discountType,
        discountValue: couponsTable.discountValue,
        minOrderAmount: couponsTable.minOrderAmount,
        maxDiscountAmount: couponsTable.maxDiscountAmount,
        endsAt: couponsTable.endsAt,
        applicableTier: couponsTable.applicableTier,
        usageLimit: couponsTable.usageLimit,
      })
      .from(couponsTable)
      .where(
        and(
          isNull(couponsTable.deletedAt),
          or(isNull(couponsTable.startsAt), lte(couponsTable.startsAt, now)),
          or(isNull(couponsTable.endsAt), gte(couponsTable.endsAt, now))
        )
      )
      .orderBy(desc(couponsTable.createdAt))
      .limit(30);

    const publicCoupons: AvailableVoucherItem[] = rawCoupons.map((c) => {
      const val = parseFloat(c.discountValue || '0');
      const minOrder = parseFloat(c.minOrderAmount || '0');
      const maxDiscount = c.maxDiscountAmount ? parseFloat(c.maxDiscountAmount) : null;
      const reqRank = TIER_RANK[c.applicableTier || 'bronze'] || 0;
      const meetsTier = userRank >= reqRank;
      const meetsMinOrder = subtotal <= 0 || subtotal >= minOrder;

      let isEligible = meetsTier && meetsMinOrder;
      let ineligibleReason = '';
      if (!meetsTier) {
        ineligibleReason = `Yêu cầu hạng ${c.applicableTier?.toUpperCase()}`;
      } else if (!meetsMinOrder) {
        ineligibleReason = `Đơn tối thiểu ${minOrder.toLocaleString('vi-VN')} ₫`;
      }

      let potentialDiscount = 0;
      if (subtotal > 0) {
        if (c.discountType === 'percent') {
          let calc = Math.round((subtotal * val) / 100);
          if (maxDiscount && calc > maxDiscount) {
            calc = maxDiscount;
          }
          potentialDiscount = calc;
        } else {
          potentialDiscount = Math.min(val, subtotal);
        }
      } else {
        potentialDiscount = c.discountType === 'fixed' ? val : 0;
      }

      return {
        id: c.id,
        code: c.code,
        type: 'public' as const,
        discountType: (c.discountType as 'percent' | 'fixed') || 'fixed',
        discountValue: val,
        minOrderValue: minOrder,
        maxDiscountAmount: maxDiscount,
        description:
          c.description ||
          (c.discountType === 'percent' ? `Giảm ${val}%` : `Giảm ${val.toLocaleString('vi-VN')} ₫`),
        validUntil: c.endsAt ? new Date(c.endsAt).toISOString() : null,
        applicableTier: c.applicableTier,
        isEligible,
        ineligibleReason,
        potentialDiscount,
      };
    });

    const totalCount = personalVouchers.length + publicCoupons.length;

    return ResponseWrapper.success({
      personalVouchers,
      publicCoupons,
      userTier,
      totalCount,
      isLoggedIn: !!userId,
    });
  } catch (error) {
    console.error('Error fetching available vouchers:', error);
    return ResponseWrapper.serverError('Lỗi server khi lấy danh sách mã giảm giá', error);
  }
}
