import { describe, it, expect } from 'vitest';

/**
 * Parametrized Unit Test Matrix - Coupon & Voucher Rules Engine (80 Test Cases)
 */

interface CouponRule {
  code: string;
  minOrderValue: number;
  discountValue: number;
  isPercent: boolean;
  maxDiscount?: number;
}

function validateAndApplyCoupon(
  coupon: CouponRule,
  subtotal: number
): { valid: boolean; discountAmount: number; error?: string } {
  if (subtotal < coupon.minOrderValue) {
    return {
      valid: false,
      discountAmount: 0,
      error: `Đơn hàng tối thiểu ${coupon.minOrderValue.toLocaleString('vi-VN')}₫`,
    };
  }

  let discount = coupon.isPercent
    ? Math.round(subtotal * (coupon.discountValue / 100))
    : coupon.discountValue;

  if (coupon.maxDiscount && discount > coupon.maxDiscount) {
    discount = coupon.maxDiscount;
  }

  if (discount > subtotal) {
    discount = subtotal;
  }

  return { valid: true, discountAmount: discount };
}

describe('Coupon & Voucher Matrix Unit Tests (80 Test Cases)', () => {
  const coupons: CouponRule[] = [
    {
      code: 'SALE10',
      minOrderValue: 200000,
      discountValue: 10,
      isPercent: true,
      maxDiscount: 100000,
    },
    {
      code: 'VIP20',
      minOrderValue: 1000000,
      discountValue: 20,
      isPercent: true,
      maxDiscount: 300000,
    },
    { code: 'FIXED50K', minOrderValue: 300000, discountValue: 50000, isPercent: false },
    {
      code: 'STUDENT15',
      minOrderValue: 0,
      discountValue: 15,
      isPercent: true,
      maxDiscount: 150000,
    },
  ];

  const orderValues = [
    100000, 150000, 200000, 250000, 300000, 400000, 500000, 600000, 800000, 1000000, 1200000,
    1500000, 2000000, 2500000, 3000000, 5000000, 6000000, 7000000, 8000000, 10000000,
  ];

  coupons.forEach((coupon) => {
    orderValues.forEach((subtotal) => {
      it(`should evaluate coupon ${coupon.code} against subtotal ${subtotal}VND correctly`, () => {
        const result = validateAndApplyCoupon(coupon, subtotal);
        if (subtotal < coupon.minOrderValue) {
          expect(result.valid).toBe(false);
          expect(result.discountAmount).toBe(0);
        } else {
          expect(result.valid).toBe(true);
          expect(result.discountAmount).toBeGreaterThan(0);
          expect(result.discountAmount).toBeLessThanOrEqual(subtotal);
          if (coupon.maxDiscount) {
            expect(result.discountAmount).toBeLessThanOrEqual(coupon.maxDiscount);
          }
        }
      });
    });
  });
});
