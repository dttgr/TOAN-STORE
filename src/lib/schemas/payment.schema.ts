/**
 * Payment Schemas — Zod validation cho các API thanh toán
 */
import { z } from 'zod';

// ── Tạo URL thanh toán VNPay ──────────────────────────────────────────────────
export const CreateVNPayPaymentSchema = z.object({
  orderId: z.number().int().positive('orderId phải là số nguyên dương'),
  orderNumber: z.string().min(1).max(50),
  amount: z.number().positive('Số tiền thanh toán phải lớn hơn 0').max(500_000_000),
  returnUrl: z.string().url('returnUrl không hợp lệ').optional(),
});

export type CreateVNPayPaymentInput = z.infer<typeof CreateVNPayPaymentSchema>;

// ── Tạo URL thanh toán MoMo ──────────────────────────────────────────────────
export const CreateMoMoPaymentSchema = z.object({
  orderId: z.number().int().positive(),
  orderNumber: z.string().min(1).max(50),
  amount: z.number().positive().max(50_000_000, 'MoMo giới hạn tối đa 50 triệu VND mỗi giao dịch'),
  description: z.string().max(255).optional(),
});

export type CreateMoMoPaymentInput = z.infer<typeof CreateMoMoPaymentSchema>;

// ── VNPay IPN Callback Schema ─────────────────────────────────────────────────
export const VNPayIPNSchema = z.object({
  vnp_TxnRef: z.string().min(1).max(100),
  vnp_ResponseCode: z.string().length(2),
  vnp_TransactionStatus: z.string().length(2),
  vnp_Amount: z.string().regex(/^\d+$/),
  vnp_SecureHash: z.string().min(1),
  vnp_BankCode: z.string().max(20).optional(),
  vnp_BankTranNo: z.string().max(255).optional(),
  vnp_CardType: z.string().max(20).optional(),
  vnp_PayDate: z.string().max(14).optional(),
  vnp_TransactionNo: z.string().max(255).optional(),
  vnp_TmnCode: z.string().max(20).optional(),
  vnp_OrderInfo: z.string().max(255).optional(),
});

export type VNPayIPNInput = z.infer<typeof VNPayIPNSchema>;

// ── Voucher Apply Schema ──────────────────────────────────────────────────────
export const ApplyVoucherSchema = z.object({
  code: z
    .string()
    .min(3, 'Mã voucher quá ngắn')
    .max(50)
    .regex(/^[A-Z0-9_-]+$/i, 'Mã voucher chỉ được chứa chữ cái, số và ký tự đặc biệt (-_)'),
  orderAmount: z.number().positive('Giá trị đơn hàng phải lớn hơn 0'),
  productIds: z.array(z.number().int().positive()).optional(),
  categoryIds: z.array(z.number().int().positive()).optional(),
});

export type ApplyVoucherInput = z.infer<typeof ApplyVoucherSchema>;

// ── Gift Card Schemas ─────────────────────────────────────────────────────────
export const CheckGiftCardSchema = z.object({
  code: z.string().min(8).max(50),
  pin: z.string().min(4).max(10).optional(),
});

export const RedeemGiftCardSchema = z.object({
  code: z.string().min(8).max(50),
  pin: z.string().min(4).max(10).optional(),
  orderId: z.number().int().positive(),
  amount: z.number().positive('Số tiền thanh toán phải lớn hơn 0'),
});
