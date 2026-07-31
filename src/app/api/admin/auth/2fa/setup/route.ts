import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { adminUsers } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { generateSecret, generateURI, verify } from 'otplib';
import { logAdminAction } from '@/lib/db/repositories/audit';
import QRCode from 'qrcode';
import { encrypt, decrypt } from '@/lib/security/encryption';

/**
 * API Quản lý thiết lập 2FA cho tài khoản Admin hiện tại.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await checkAdminAuth();
    if (!session) return ResponseWrapper.unauthorized();

    const body = await request.json();
    const { action, secret } = body;
    const submittedOtp = typeof body.otp === 'string' ? body.otp : body.token;
    const normalizedOtp = typeof submittedOtp === 'string' ? submittedOtp.trim() : '';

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
      if (!normalizedOtp || !secret) {
        return ResponseWrapper.error('OTP và Secret là bắt buộc', 400);
      }

      const isValid = verify({ token: normalizedOtp, secret });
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
          twoFactorSecret: encrypt(secret),
          twoFactorEnabled: 1,
          twoFactorType: 'totp',
          tokenVersion: sql`${adminUsers.tokenVersion} + 1`,
        })
        .where(eq(adminUsers.id, session.userId));

      await clearAdminAuthCache(session.userId);

      await logAdminAction(
        session.userId,
        'ENABLE_2FA',
        'admin_auth',
        session.userId,
        { twoFactorEnabled: 0 },
        { twoFactorEnabled: 1 },
        request
      );

      return ResponseWrapper.success(null, 'Đã kích hoạt bảo mật 2 lớp thành công');
    }

    if (action === 'disable') {
      // 3. Tắt 2FA sau khi xác minh OTP hiện tại
      if (!normalizedOtp) {
        return ResponseWrapper.error('Vui lòng nhập mã OTP để tắt 2FA', 400);
      }

      const [admin] = await db
        .select({
          twoFactorSecret: adminUsers.twoFactorSecret,
          twoFactorEnabled: adminUsers.twoFactorEnabled,
        })
        .from(adminUsers)
        .where(eq(adminUsers.id, session.userId))
        .limit(1);

      if (!admin?.twoFactorEnabled) {
        return ResponseWrapper.error('2FA chưa được bật', 400);
      }

      if (!admin.twoFactorSecret) {
        return ResponseWrapper.error('Không tìm thấy secret 2FA', 400);
      }

      const isValid = verify({ token: normalizedOtp, secret: decrypt(admin.twoFactorSecret) });
      if (!isValid) {
        return ResponseWrapper.error('Mã OTP không chính xác', 400);
      }

      await db
        .update(adminUsers)
        .set({
          twoFactorSecret: null,
          twoFactorEnabled: 0,
          twoFactorType: null,
          tokenVersion: sql`${adminUsers.tokenVersion} + 1`,
        })
        .where(eq(adminUsers.id, session.userId));

      await clearAdminAuthCache(session.userId);

      await logAdminAction(
        session.userId,
        'DISABLE_2FA',
        'admin_auth',
        session.userId,
        { twoFactorEnabled: 1 },
        { twoFactorEnabled: 0 },
        request
      );

      return ResponseWrapper.success(null, 'Đã tắt bảo mật 2 lớp');
    }

    return ResponseWrapper.error('Hành động không hợp lệ', 400);
  } catch (error) {
    console.error('2FA Setup Error:', error);
    return ResponseWrapper.serverError('Internal Server Error');
  }
}

async function clearAdminAuthCache(adminId: number) {
  try {
    const { getRedisConnection } = await import('@/lib/redis/redis');
    const redis = getRedisConnection();
    await redis.del(`admin_auth:${adminId}`);
  } catch {
    // Token version in DB still revokes stale sessions when Redis is unavailable.
  }
}
