/**
 * User Schemas — Zod validation cho các API người dùng
 */
import { z } from 'zod';

// ── Đăng ký tài khoản ─────────────────────────────────────────────────────────
export const RegisterSchema = z
  .object({
    fullName: z.string().min(2, 'Họ và tên phải có ít nhất 2 ký tự').max(100),
    email: z.string().email('Địa chỉ email không hợp lệ').max(255),
    password: z
      .string()
      .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
      .max(128)
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Mật khẩu phải có chữ hoa, chữ thường và số'),
    confirmPassword: z.string(),
    phone: z
      .string()
      .regex(/^(0|\+84)[3-9]\d{8}$/, 'Số điện thoại không hợp lệ')
      .optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

export type RegisterInput = z.infer<typeof RegisterSchema>;

// ── Đăng nhập ─────────────────────────────────────────────────────────────────
export const LoginSchema = z.object({
  email: z.string().email('Email không hợp lệ').max(255),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu').max(128),
  remember: z.boolean().optional().default(false),
});

export type LoginInput = z.infer<typeof LoginSchema>;

// ── Đổi mật khẩu ─────────────────────────────────────────────────────────────
export const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại').max(128),
    newPassword: z
      .string()
      .min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự')
      .max(128)
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Mật khẩu mới phải có chữ hoa, chữ thường và số'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;

// ── Cập nhật thông tin cá nhân ────────────────────────────────────────────────
export const UpdateProfileSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  phone: z
    .string()
    .regex(/^(0|\+84)[3-9]\d{8}$/, 'Số điện thoại không hợp lệ')
    .optional()
    .nullable(),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày sinh không hợp lệ (YYYY-MM-DD)')
    .optional()
    .nullable(),
  gender: z.enum(['male', 'female', 'other']).optional().nullable(),
  avatarUrl: z.string().url().max(1000).optional().nullable(),
});

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

// ── Quên mật khẩu ────────────────────────────────────────────────────────────
export const ForgotPasswordSchema = z.object({
  email: z.string().email('Email không hợp lệ').max(255),
});

// ── Reset mật khẩu ────────────────────────────────────────────────────────────
export const ResetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Token không hợp lệ'),
    newPassword: z
      .string()
      .min(8, 'Mật khẩu phải có ít nhất 8 ký tự')
      .max(128)
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Mật khẩu mới phải có chữ hoa, chữ thường và số'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

// ── Địa chỉ người dùng ────────────────────────────────────────────────────────
export const UserAddressSchema = z.object({
  recipientName: z.string().min(2).max(100),
  phone: z.string().regex(/^(0|\+84)[3-9]\d{8}$/, 'Số điện thoại không hợp lệ'),
  addressLine: z.string().min(5).max(500),
  ward: z.string().optional(),
  district: z.string().min(1).max(100),
  city: z.string().min(1).max(100),
  isDefault: z.boolean().optional().default(false),
  label: z.enum(['home', 'work', 'other']).optional().default('home'),
});

export type UserAddressInput = z.infer<typeof UserAddressSchema>;
