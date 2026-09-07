import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { db } from '@/lib/db/drizzle';
import { adminUsers as adminUsersTable } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { LoginRequest } from '@/types/auth';
import { ADMIN_TOKEN, getJwtSecret, isSecureCookie } from '@/lib/auth/auth';
import { hashEmail } from '@/lib/security/encryption';
import { getRedisConnection } from '@/lib/redis/redis';
import crypto from 'crypto';
import { sendEmail, wrapEmailHtml } from '@/lib/mail/mail';
import { ResponseWrapper } from '@/lib/api/api-response';

import { NextResponse } from 'next/server';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { IpBlocklistRepository } from '@/lib/db/repositories/ip-blocklist';
import { getClientIp } from '@/lib/security/ip-utils';
import { RedisRateLimiter } from '@/lib/redis/rateLimit';

/**
 * API Đăng nhập dành riêng cho quản trị viên (Admin).
 * Đặc điểm:
 * - Truy vấn từ bảng `admin_users` riêng biệt để tách bạch quyền hạn.
 * - Cơ chế bảo vệ Brute-force: Tự động khóa tài khoản sau 5 lần nhập sai trong 15 phút.
 * - Cơ chế bảo vệ DoS: Giới hạn 10 request/phút theo IP (Rate Limit).
 * - Hỗ trợ Xác thực 2 bước (2FA) qua Email hoặc TOTP.
 * - Cấp phát Token quản trị (ADMIN_TOKEN) thời hạn 7 ngày.
 */
async function loginHandler(req: Request) {
  try {
    const ip = await getClientIp(req);

    // 0. Check if IP is blocked
    const isIpBlocked = await IpBlocklistRepository.isBlocked(ip);
    if (isIpBlocked) {
      return ResponseWrapper.forbidden(
        'Địa chỉ IP của bạn tạm thời bị chặn do hoạt động nghi vấn.'
      );
    }

    let body: Partial<LoginRequest>;
    try {
      body = await req.json();
    } catch {
      return ResponseWrapper.error('Dữ liệu yêu cầu không hợp lệ.', 400);
    }

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) {
      return ResponseWrapper.error('Email và mật khẩu là bắt buộc', 400);
    }

    // Rate Limit per IP + Email
    const rateCheck = await RedisRateLimiter.checkLoginLimit(ip, email);
    if (!rateCheck.success) {
      const secondsLeft = Math.max(1, Math.ceil((rateCheck.reset - Date.now()) / 1000));
      return new NextResponse(
        JSON.stringify({
          success: false,
          message: `Thao tác quá nhiều lần. Vui lòng thử lại sau ${secondsLeft} giây.`,
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            ...RedisRateLimiter.getHeaders(rateCheck),
          },
        }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return ResponseWrapper.error('Email không hợp lệ', 400);
    }

    if (password.length < 6) {
      return ResponseWrapper.error('Mật khẩu phải có ít nhất 6 ký tự', 400);
    }

    // Hăm email để tìm kiếm (PII Blind Index)
    const emailHash = hashEmail(email);

    // Tìm người dùng theo email_hash trong bảng admin_users sử dụng Drizzle ORM
    const [user] = await db
      .select()
      .from(adminUsersTable)
      .where(and(eq(adminUsersTable.emailHash, emailHash), eq(adminUsersTable.isActive, 1)))
      .limit(1);

    if (!user) {
      return ResponseWrapper.unauthorized('Email hoặc mật khẩu không chính xác');
    }

    // 1. Kiểm tra Lockout
    if (user.lockoutUntil && new Date(user.lockoutUntil) > new Date()) {
      const waitMins = Math.ceil((new Date(user.lockoutUntil).getTime() - Date.now()) / 60000);
      return ResponseWrapper.forbidden(
        `Tài khoản tạm khóa. Vui lòng thử lại sau ${waitMins} phút.`
      );
    }

    // 2. Kiểm tra mật khẩu
    const isPasswordValid = await bcrypt.compare(password, user.password || '');

    if (!isPasswordValid) {
      // Tăng số lần sai
      const newAttempts = (user.failedLoginAttempts || 0) + 1;
      const updateData: any = { failedLoginAttempts: newAttempts };

      if (newAttempts >= 5) {
        updateData.lockoutUntil = new Date(Date.now() + 15 * 60 * 1000); // Khóa 15p
      }

      await db.update(adminUsersTable).set(updateData).where(eq(adminUsersTable.id, user.id));

      return ResponseWrapper.unauthorized('Email hoặc mật khẩu không chính xác', {
        attemptsLeft: Math.max(0, 5 - newAttempts),
      });
    }

    // 3. Reset failed attempts khi đúng pass
    if (user.failedLoginAttempts && user.failedLoginAttempts > 0) {
      await db
        .update(adminUsersTable)
        .set({ failedLoginAttempts: 0, lockoutUntil: null })
        .where(eq(adminUsersTable.id, user.id));
    }

    // 4. Kiểm tra 2FA
    if (user.twoFactorEnabled) {
      if (user.twoFactorType !== 'totp') {
        // Tạo mã OTP email chỉ khi tài khoản dùng phương thức email OTP.
        const otp = crypto.randomInt(100000, 999999).toString();
        const redis = getRedisConnection();
        await redis.set(`otp:admin_login:${user.id}`, otp, 'EX', 300); // 5 phút

        const html = wrapEmailHtml(
          'Mã xác thực Admin',
          'lock',
          `
          <p>Xin chào&nbsp;<strong class="text-highlight">${user.fullName},</strong></p>
          <p>Bạn vừa thực hiện đăng nhập vào trang Quản trị. Đây là mã xác thực 2 bước của bạn:</p>
          <div class="box">
            <p>Mã xác thực</p>
            <h2 style="letter-spacing: 8px;">${otp}</h2>
          </div>
          <div class="note-box">
            <p class="note-title">Lưu ý:</p>
            <ul class="note-list">
              <li>Mã này có hiệu lực trong <strong>5 phút</strong></li>
              <li>Nếu không phải bạn, hãy đổi mật khẩu ngay lập tức</li>
            </ul>
          </div>
        `
        );

        await sendEmail({
          to: email,
          subject: `[Security] Mã xác thực Admin: ${otp}`,
          html,
        }).catch(console.error);
      }

      const preAuthTicket = jwt.sign(
        {
          adminId: user.id,
          email,
          purpose: '2fa_admin_login',
        },
        getJwtSecret(),
        { expiresIn: '5m', issuer: 'toan-store', audience: '2fa_admin' }
      );

      const mfaState = {
        requires2FA: true,
        twoFactorType: user.twoFactorType === 'totp' ? 'totp' : 'email',
        adminId: user.id,
        email: email,
        ticket: preAuthTicket,
      };

      return ResponseWrapper.success(mfaState, 'Yêu cầu xác thực 2 bước');
    }

    // 5. Nếu không có 2FA, cấp token như cũ
    const token = jwt.sign(
      { userId: user.id, email: user.email, tv: user.tokenVersion },
      getJwtSecret(),
      {
        expiresIn: '7d',
        issuer: 'toan-store',
        audience: 'admin',
      }
    );

    // Lưu token vào cookie
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_TOKEN, token, {
      httpOnly: true,
      path: '/',
      secure: isSecureCookie(),
      maxAge: 60 * 60 * 24 * 7, // 7 ngày
      sameSite: 'strict',
    });

    // Trả về thông tin người dùng (không bao gồm mật khẩu)
    const { password: _, ...userWithoutPassword } = user;

    const authUser = {
      ...userWithoutPassword,
      firstName: user.fullName?.split(' ')[0] || '',
      lastName: user.fullName?.split(' ').slice(1).join(' ') || '',
    };

    return ResponseWrapper.success({ user: authUser }, 'Đăng nhập thành công');
  } catch (error) {
    console.error('Lỗi đăng nhập:', error);
    return ResponseWrapper.serverError('Đã xảy ra lỗi khi đăng nhập', error);
  }
}

export const POST = withRateLimit(loginHandler, {
  tag: 'admin_login',
  limit: 10,
  windowMs: 60 * 1000, // 1 phút
});
