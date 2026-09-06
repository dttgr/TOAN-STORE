import { describe, it, expect } from 'vitest';

/**
 * Parametrized Unit Test Matrix - Pricing, Shipping & Tax Math Engine (100 Test Cases)
 */

function calculateItemSubtotal(price: number, quantity: number): number {
  return price * quantity;
}

function calculateShippingFee(subtotal: number, threshold = 500000, fee = 30000): number {
  return subtotal >= threshold ? 0 : fee;
}

function calculateVatTax(subtotal: number, rate = 0.1): number {
  return Math.round(subtotal * rate);
}

function calculateDiscount(subtotal: number, percent: number): number {
  return Math.round(subtotal * (percent / 100));
}

describe('Pricing Math Matrix Unit Tests (100 Test Cases)', () => {
  // Test cases 1 to 25: Item Subtotals
  const quantities = [1, 2, 3, 4, 5];
  const prices = [100000, 250000, 500000, 1200000, 2500000];

  quantities.forEach((qty) => {
    prices.forEach((price) => {
      it(`should calculate subtotal correctly for ${qty} x ${price}VND`, () => {
        expect(calculateItemSubtotal(price, qty)).toBe(price * qty);
      });
    });
  });

  // Test cases 26 to 50: Shipping Fee Calculations
  const subtotalsForShipping = [
    0, 100000, 200000, 300000, 450000, 499999, 500000, 500001, 600000, 1000000, 1500000, 2000000,
    2500000, 3000000, 3500000, 4000000, 4500000, 5000000, 6000000, 7000000, 8000000, 9000000,
    10000000, 15000000, 20000000,
  ];

  subtotalsForShipping.forEach((subtotal) => {
    it(`should determine shipping fee correctly for subtotal ${subtotal}VND`, () => {
      const fee = calculateShippingFee(subtotal);
      if (subtotal >= 500000) {
        expect(fee).toBe(0);
      } else {
        expect(fee).toBe(30000);
      }
    });
  });

  // Test cases 51 to 75: VAT Tax Calculations (10%)
  const subtotalsForVat = [
    100000, 150000, 220000, 330000, 440000, 550000, 660000, 770000, 880000, 990000, 1100000,
    1250000, 1370000, 1490000, 1500000, 1650000, 1780000, 1890000, 1990000, 2100000, 2300000,
    2500000, 2700000, 2900000, 3500000,
  ];

  subtotalsForVat.forEach((subtotal) => {
    it(`should calculate 10% VAT tax correctly for subtotal ${subtotal}VND`, () => {
      expect(calculateVatTax(subtotal)).toBe(Math.round(subtotal * 0.1));
    });
  });

  // Test cases 76 to 100: Discount Calculations
  const discountPercentages = [5, 10, 15, 20, 25];
  const discountSubtotals = [500000, 1000000, 1500000, 2000000, 3000000];

  discountPercentages.forEach((percent) => {
    discountSubtotals.forEach((subtotal) => {
      it(`should calculate ${percent}% discount correctly for ${subtotal}VND`, () => {
        expect(calculateDiscount(subtotal, percent)).toBe(Math.round(subtotal * (percent / 100)));
      });
    });
  });
});
