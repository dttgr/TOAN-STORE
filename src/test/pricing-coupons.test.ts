import { describe, it, expect } from 'vitest';

/**
 * Unit Test Suite - Pricing, Taxes, Coupons & Gift Cards Engine
 */

function calculateOrderTotal({
  subtotal,
  freeShippingThreshold = 500000,
  domesticShippingCost = 30000,
  voucherDiscount = 0,
  membershipDiscountPercent = 0,
  giftCardBalance = 0,
  hasGiftWrap = false,
  giftWrapFee = 25000,
}: {
  subtotal: number;
  freeShippingThreshold?: number;
  domesticShippingCost?: number;
  voucherDiscount?: number;
  membershipDiscountPercent?: number;
  giftCardBalance?: number;
  hasGiftWrap?: boolean;
  giftWrapFee?: number;
}) {
  const shippingFee = subtotal >= freeShippingThreshold ? 0 : domesticShippingCost;
  const membershipDiscount = Math.round(subtotal * (membershipDiscountPercent / 100));
  const totalDiscount = voucherDiscount + membershipDiscount;
  const clampedDiscount = Math.min(subtotal, totalDiscount);
  const vatTax = Math.round(subtotal * 0.1);
  const giftWrapCost = hasGiftWrap ? giftWrapFee : 0;

  let netTotal = subtotal + shippingFee + vatTax + giftWrapCost - clampedDiscount;
  if (netTotal < 0) netTotal = 0;

  const appliedGiftCardDeduction = Math.min(netTotal, giftCardBalance);
  const finalAmountToPay = netTotal - appliedGiftCardDeduction;

  return {
    shippingFee,
    vatTax,
    membershipDiscount,
    clampedDiscount,
    netTotal,
    appliedGiftCardDeduction,
    finalAmountToPay,
  };
}

describe('Pricing & Coupon Engine Unit Tests', () => {
  it('should calculate free shipping when subtotal >= 500,000đ', () => {
    const res = calculateOrderTotal({ subtotal: 600000 });
    expect(res.shippingFee).toBe(0);
    expect(res.vatTax).toBe(60000);
    expect(res.finalAmountToPay).toBe(660000);
  });

  it('should charge 30,000đ shipping when subtotal < 500,000đ', () => {
    const res = calculateOrderTotal({ subtotal: 300000 });
    expect(res.shippingFee).toBe(30000);
    expect(res.vatTax).toBe(30000);
    expect(res.finalAmountToPay).toBe(360000);
  });

  it('should apply membership discount correctly for Gold tier (5%)', () => {
    const res = calculateOrderTotal({ subtotal: 1000000, membershipDiscountPercent: 5 });
    expect(res.membershipDiscount).toBe(50000);
    expect(res.shippingFee).toBe(0);
    expect(res.vatTax).toBe(100000);
    expect(res.finalAmountToPay).toBe(1050000);
  });

  it('should clamp total discount so it does not exceed subtotal', () => {
    const res = calculateOrderTotal({ subtotal: 200000, voucherDiscount: 300000 });
    expect(res.clampedDiscount).toBe(200000);
  });

  it('should deduct gift card balance from net total', () => {
    const res = calculateOrderTotal({ subtotal: 1000000, giftCardBalance: 500000 });
    expect(res.appliedGiftCardDeduction).toBe(500000);
    expect(res.finalAmountToPay).toBe(600000);
  });

  it('should handle full gift card payment resulting in 0đ to pay', () => {
    const res = calculateOrderTotal({ subtotal: 200000, giftCardBalance: 1000000 });
    expect(res.appliedGiftCardDeduction).toBe(250000); // 200k subtotal + 30k ship + 20k vat = 250k
    expect(res.finalAmountToPay).toBe(0);
  });
});
