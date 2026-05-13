import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { adminUsers } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { generateSecret, generateURI, verify } from 'otplib';
import QRCode from 'qrcode';

/**
 * API Quản lý thiết lập 2FA cho tài khoản Admin hiện tại.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await checkAdminAuth();
    if (!session) return ResponseWrapper.unauthorized();

    const body = await request.json();
    const { action, otp, secret } = body;

    if (action === 'generate') {
      // 1. Tạo Secret mới (Chưa lưu vào DB ngay, chỉ gửi về Client để quét)
      const newSecret = generateSecret();
      const otpauth = generateURI({
        label: session.email,
        issuer: 'TOAN Store Admin',
        secret: newSecret,
      });

      const qrCodeUrl = await QRCode.toDataURL(otpauth);

      return ResponseWrapper.success({
        secret: newSecret,
        qrCode: qrCodeUrl,
      });
    }

    if (action === 'enable') {
      // 2. Xác minh mã OTP và kích hoạt 2FA
      if (!otp || !secret) {
        return ResponseWrapper.error('OTP và Secret là bắt buộc', 400);
      }

      const isValid = verify({ token: otp, secret });
      if (!isValid) {
        return ResponseWrapper.error(
          'Mã OTP không chính xác. Vui lòng quét lại hoặc thử lại.',
          400
        );
      }

      // Lưu Secret vào DB và bật 2FA
      await db
        .update(adminUsers)
        .set({
          twoFactorSecret: secret,
          twoFactorEnabled: 1,
          twoFactorType: 'totp',
        })
        .where(eq(adminUsers.id, session.userId));

      return ResponseWrapper.success(null, 'Đã kích hoạt bảo mật 2 lớp thành công');
    }

    if (action === 'disable') {
      // 3. Tắt 2FA
      // (Lưu ý: Thực tế nên yêu cầu OTP hoặc mật khẩu để tắt)
      await db
        .update(adminUsers)
        .set({
          twoFactorSecret: null,
          twoFactorEnabled: 0,
        })
        .where(eq(adminUsers.id, session.userId));

      return ResponseWrapper.success(null, 'Đã tắt bảo mật 2 lớp');
    }

    return ResponseWrapper.error('Hành động không hợp lệ', 400);
  } catch (error) {
    console.error('2FA Setup Error:', error);
    return ResponseWrapper.serverError('Internal Server Error');
  }
}
