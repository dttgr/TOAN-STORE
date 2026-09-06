/**
 * Order Schemas — Zod validation cho các API đơn hàng
 */
import { z } from 'zod';

// ── Địa chỉ giao hàng ─────────────────────────────────────────────────────────
export const ShippingAddressSchema = z.object({
  recipientName: z.string().min(2, 'Tên người nhận phải có ít nhất 2 ký tự').max(100),
  phone: z.string().regex(/^(0|\+84)[3-9]\d{8}$/, 'Số điện thoại không hợp lệ (ví dụ: 0912345678)'),
  addressLine: z.string().min(5, 'Địa chỉ phải có ít nhất 5 ký tự').max(500),
  ward: z.string().optional(),
  district: z.string().min(1, 'Vui lòng chọn quận/huyện').max(100),
  city: z.string().min(1, 'Vui lòng chọn tỉnh/thành phố').max(100),
});

// ── Order Item ────────────────────────────────────────────────────────────────
export const OrderItemSchema = z.object({
  productId: z.number().int().positive('productId phải là số nguyên dương'),
  variantId: z.number().int().positive('variantId phải là số nguyên dương'),
  productName: z.string().max(500).optional(), // Display only, ignored on server
  quantity: z.number().int().min(1, 'Số lượng phải ít nhất là 1').max(99),
  // price KHÔNG nhận từ client — server luôn re-fetch từ DB để tránh price manipulation
});

// ── Tạo đơn hàng ─────────────────────────────────────────────────────────────
export const CreateOrderSchema = z.object({
  items: z.array(OrderItemSchema).min(1, 'Đơn hàng phải có ít nhất 1 sản phẩm').max(50),
  shippingAddress: ShippingAddressSchema,
  paymentMethod: z.enum(['cod', 'vnpay', 'momo', 'zalopay', 'bank_transfer', 'gift_card']),
  notes: z.string().max(500).optional(),
  voucherCode: z.string().max(50).optional(),
  shippingFee: z.number().nonnegative().optional(),
  voucherDiscount: z.number().nonnegative().optional(),
  giftCardCode: z.string().max(50).optional(),
  giftCardAmount: z.number().nonnegative().optional(),
});

export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;

// ── Cập nhật trạng thái đơn hàng (Admin) ─────────────────────────────────────
export const UpdateOrderStatusSchema = z.object({
  status: z.enum([
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'returned',
  ]),
  notes: z.string().max(1000).optional(),
  trackingNumber: z.string().max(100).optional(),
  carrierId: z.number().int().positive().optional(),
});

export type UpdateOrderStatusInput = z.infer<typeof UpdateOrderStatusSchema>;

// ── Tra cứu đơn hàng ─────────────────────────────────────────────────────────
export const OrderLookupSchema = z.object({
  orderNumber: z.string().min(1, 'Vui lòng nhập mã đơn hàng').max(50),
  phone: z.string().regex(/^(0|\+84)[3-9]\d{8}$/, 'Số điện thoại không hợp lệ'),
});

export type OrderLookupInput = z.infer<typeof OrderLookupSchema>;
