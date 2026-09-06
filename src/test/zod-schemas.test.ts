import { describe, it, expect } from 'vitest';
import { z } from 'zod';

// Re-declarations / Imports of validation schemas for testing
const NewsletterSchema = z.object({
  email: z.string().email('Email không hợp lệ').max(255),
  name: z.string().max(100).optional(),
});

const CartSingleAddSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
  size: z.string().min(1).max(20),
  color: z.string().max(50).optional(),
});

const RefundCreateSchema = z.object({
  orderId: z.coerce.number().int().positive(),
  amount: z.number().positive('Số tiền hoàn phải lớn hơn 0'),
  reason: z.string().min(10, 'Lý do phải có ít nhất 10 ký tự').max(1000),
  images: z.array(z.string().url().max(2000)).max(5).optional(),
});

const WishlistSchema = z.object({
  productId: z.coerce.number().int().positive('productId phải là số nguyên dương'),
});

const AdminCreateCouponSchema = z
  .object({
    code: z
      .string()
      .min(3, 'Mã giảm giá phải từ 3 ký tự')
      .max(50)
      .transform((v) => v.toUpperCase()),
    description: z.string().max(500).optional().default(''),
    discount_type: z.enum(['fixed', 'percent'], {
      message: 'Loại giảm giá không hợp lệ (fixed hoặc percent)',
    }),
    discount_value: z.coerce.number().positive('Giá trị giảm giá phải lớn hơn 0'),
    min_order_amount: z.coerce.number().min(0).optional().nullable(),
    max_discount_amount: z.coerce.number().min(0).optional().nullable(),
    starts_at: z.string().optional().nullable(),
    ends_at: z.string().optional().nullable(),
    usage_limit: z.coerce.number().int().positive().optional().nullable(),
    usage_limit_per_user: z.coerce.number().int().positive().optional().nullable(),
    applicable_tier: z.enum(['bronze', 'silver', 'gold', 'platinum']).optional().nullable(),
  })
  .refine(
    (data) => {
      if (data.discount_type === 'percent' && data.discount_value > 100) {
        return false;
      }
      return true;
    },
    { message: 'Phần trăm giảm giá không được vượt quá 100%', path: ['discount_value'] }
  );

describe('Zod Schema Validations (Phase 5 & 6)', () => {
  describe('NewsletterSchema', () => {
    it('validates correct email and name', () => {
      const res = NewsletterSchema.safeParse({ email: 'user@nike.com', name: 'John' });
      expect(res.success).toBe(true);
    });

    it('rejects invalid email addresses', () => {
      const res = NewsletterSchema.safeParse({ email: 'not-an-email' });
      expect(res.success).toBe(false);
    });
  });

  describe('CartSingleAddSchema', () => {
    it('accepts valid cart item payload and converts string numeric inputs', () => {
      const res = CartSingleAddSchema.safeParse({
        productId: '101',
        quantity: '2',
        size: 'US 10',
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.productId).toBe(101);
        expect(res.data.quantity).toBe(2);
      }
    });

    it('rejects zero or negative quantities', () => {
      const res = CartSingleAddSchema.safeParse({
        productId: 101,
        quantity: 0,
        size: 'US 10',
      });
      expect(res.success).toBe(false);
    });
  });

  describe('RefundCreateSchema', () => {
    it('validates correct refund submission', () => {
      const res = RefundCreateSchema.safeParse({
        orderId: 50,
        amount: 150000,
        reason: 'Sản phẩm giao nhầm màu sắc và bị lỗi chỉ may',
      });
      expect(res.success).toBe(true);
    });

    it('rejects reason shorter than 10 characters', () => {
      const res = RefundCreateSchema.safeParse({
        orderId: 50,
        amount: 100000,
        reason: 'Lỗi',
      });
      expect(res.success).toBe(false);
    });
  });

  describe('WishlistSchema', () => {
    it('accepts valid positive integer productId', () => {
      const res = WishlistSchema.safeParse({ productId: '42' });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.productId).toBe(42);
      }
    });

    it('rejects invalid string or non-positive product ID', () => {
      const res = WishlistSchema.safeParse({ productId: '-5' });
      expect(res.success).toBe(false);
    });
  });

  describe('AdminCreateCouponSchema', () => {
    it('transforms code to uppercase and parses valid discount percent', () => {
      const res = AdminCreateCouponSchema.safeParse({
        code: 'sale20',
        discount_type: 'percent',
        discount_value: 20,
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.code).toBe('SALE20');
      }
    });

    it('rejects percent discount greater than 100', () => {
      const res = AdminCreateCouponSchema.safeParse({
        code: 'BADDISCOUNT',
        discount_type: 'percent',
        discount_value: 150,
      });
      expect(res.success).toBe(false);
    });
  });
});
