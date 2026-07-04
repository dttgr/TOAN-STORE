import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/db/mysql';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { hashEmail } from '@/lib/security/encryption';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * API Đặt lại mật khẩu mới thông qua Token.
 * Quy trình:
 * 1. Kiểm tra Token có hợp lệ, chưa sử dụng và chưa hết hạn (1 giờ).
 * 2. Mã hóa mật khẩu mới bằng bcrypt trước khi lưu.
 * 3. Đánh dấu Token đã sử dụng để tránh tấn công Replay.
 * 4. Tăng token_version để ngay lập tức vô hiệu hóa các phiên đăng nhập cũ trên thiết bị khác.
 */
async function resetPasswordHandler(req: Request) {
  try {
    const { token, password } = await req.json();

    if (!token || !password) {
      return ResponseWrapper.error('Thiếu thông tin', 400);
    }

    if (password.length < 8) {
      return ResponseWrapper.error('Mật khẩu mới phải có ít nhất 8 ký tự', 400);
    }

    // Validate token
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const resets = (await executeQuery(
      `SELECT * FROM password_resets 
       WHERE token = ? AND used = 0 AND expires_at > NOW()`,
      [hashedToken]
    )) as any[];

    if (resets.length === 0) {
      return ResponseWrapper.error('Token không hợp lệ hoặc đã hết hạn', 400);
    }

    const resetRecord = resets[0];
    const emailHash = resetRecord.email_hash || hashEmail(resetRecord.email);

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update user password and increment token_version for session invalidation
    await executeQuery(
      'UPDATE users SET password = ?, token_version = token_version + 1 WHERE email_hash = ?',
      [hashedPassword, emailHash]
    );

    // Mark token as used
    await executeQuery('UPDATE password_resets SET used = 1 WHERE id = ?', [resetRecord.id]);

    return ResponseWrapper.success(null, 'Đặt lại mật khẩu thành công');
  } catch (error) {
    console.error('Reset password error:', error);
    return ResponseWrapper.serverError('Có lỗi xảy ra. Vui lòng thử lại sau.', error);
  }
}

export const POST = withRateLimit(resetPasswordHandler, {
  tag: 'auth_reset',
  limit: 10,
  windowMs: 60 * 60 * 1000, // 10 attempts per hour
});
