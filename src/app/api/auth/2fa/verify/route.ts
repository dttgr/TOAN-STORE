import { NextRequest } from 'next/server';
import { executeQuery } from '@/lib/db/mysql';
import { getRedisConnection } from '@/lib/redis/redis';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import {
  AUTH_TOKEN,
  REFRESH_TOKEN,
  generateAccessToken,
  generateRefreshToken,
  isSecureCookie,
} from '@/lib/auth/auth';
import { logSecurityEvent } from '@/lib/db/repositories/audit';
import { decrypt, hashEmail } from '@/lib/security/encryption';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { getClientIp } from '@/lib/security/ip-utils';

export const dynamic = 'force-dynamic';

interface User2FARow {
  id: number;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  phone_encrypted: string | null;
  date_of_birth: string | Date | null;
  gender: string | null;
  is_active: number;
  is_verified: number;
  is_encrypted: number;
  token_version: number;
}

/**
 * API Xác thực mã OTP và hoàn tất đăng nhập.
 * Chốt chặn bảo mật:
 * - So khớp mã OTP từ Redis.
 * - Nếu khớp, tiến hành xóa mã OTP ngay lập tức (Single Use).
 * - Cấp phát bộ đôi JWT (Access & Refresh Token) tương tự luồng login thông thường.
 * - Ghi nhật ký sự kiện bảo mật (Security Event) để theo dõi lịch sử truy cập.
 */
async function verifyUser2FAHandler(request: NextRequest) {
  try {
    const { email, otp, ticket } = await request.json();

    if (!email || !otp) {
      return ResponseWrapper.error('Email and OTP are required', 400);
    }

    if (!ticket) {
      return ResponseWrapper.unauthorized('Yêu cầu pre-auth ticket hợp lệ trước khi xác thực OTP');
    }

    // Verify ticket
    let decodedTicket: any;
    try {
      decodedTicket = jwt.verify(
        ticket,
        process.env.JWT_SECRET || 'dev_fallback_secret_32_chars_long_!',
        { issuer: 'toan-store', audience: '2fa' }
      );
    } catch {
      return ResponseWrapper.unauthorized(
        'Phiên xác thực 2FA đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.'
      );
    }

    // Find user (Sử dụng Blind Index bằng email_hash)
    const emailHash = hashEmail(email);
    const users = await executeQuery<User2FARow[]>(
      'SELECT * FROM users WHERE email_hash = ? AND is_active = 1 AND is_banned = 0 AND deleted_at IS NULL',
      [emailHash]
    );

    if (users.length === 0) {
      return ResponseWrapper.unauthorized('Invalid credentials');
    }

    const user = users[0];

    if (decodedTicket.userId !== user.id || decodedTicket.purpose !== '2fa_login') {
      return ResponseWrapper.unauthorized('Ticket xác thực không khớp với tài khoản');
    }
    const ip = await getClientIp(request);

    // Verify OTP from Redis
    const redis = getRedisConnection();
    const key = `otp:login:${user.id}`;
    const storedOtp = await redis.get(key);

    if (!storedOtp || storedOtp !== otp.toString()) {
      await logSecurityEvent('login_failed', ip, user.id, {
        emailHash,
        reason: 'Invalid OTP for 2FA',
      });
      return ResponseWrapper.unauthorized('Mã OTP không hợp lệ hoặc đã hết hạn');
    }

    // OTP verified — delete it
    await redis.del(key);

    // Generate tokens (same as login route)
    const payload = {
      userId: user.id,
      email: user.email,
      tv: user.token_version,
    };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    // Store refresh token in Redis
    try {
      await redis.set(`refresh_token:${user.id}`, refreshToken, 'EX', 7 * 24 * 60 * 60);
    } catch {
      /* continue */
    }

    // Set cookies
    const cookieStore = await cookies();

    cookieStore.set(AUTH_TOKEN, accessToken, {
      httpOnly: true,
      path: '/',
      secure: isSecureCookie(),
      maxAge: 15 * 60,
      sameSite: 'strict',
    });

    cookieStore.set(REFRESH_TOKEN, refreshToken, {
      httpOnly: true,
      path: '/',
      secure: isSecureCookie(),
      maxAge: 7 * 24 * 60 * 60,
      sameSite: 'strict',
    });

    await logSecurityEvent('login_success', ip, user.id, { emailHash, method: '2fa_email' });

    const authUser = {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      phone:
        user.is_encrypted && user.phone_encrypted
          ? decrypt(user.phone_encrypted)
          : user.phone !== '***'
            ? user.phone || ''
            : '',
      dateOfBirth: user.date_of_birth,
      gender: user.gender,
      isActive: user.is_active,
      isVerified: user.is_verified,
    };

    return ResponseWrapper.success({ user: authUser }, 'Đăng nhập thành công');
  } catch (error) {
    console.error('2FA verify error:', error);
    return ResponseWrapper.serverError('OTP verification failed', error);
  }
}

export const POST = withRateLimit(verifyUser2FAHandler, {
  tag: 'auth_2fa',
  limit: 5,
  windowMs: 5 * 60 * 1000,
});
