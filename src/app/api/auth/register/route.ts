import bcrypt from 'bcrypt';
import { db } from '@/lib/db/drizzle';
import { users as usersTable } from '@/lib/db/schema';
import { eq, and, isNull } from 'drizzle-orm';
import { sendWelcomeEmail } from '@/lib/mail/mail';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { encrypt, hashEmail } from '@/lib/security/encryption';
import { ResponseWrapper } from '@/lib/api/api-response';
import { stripHtmlTags, normalizeEmail } from '@/lib/security/sanitize';

const REGISTER_NAME_MAX_LENGTH = 100;
const ALLOWED_GENDERS = new Set(['male', 'female', 'other']);

function isValidDateOnly(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date <= new Date();
}

/**
 * API Đăng ký tài khoản người mới.
 * Quy trình xử lý và bảo mật:
 * 1. Chống trùng lặp: Kiểm tra tính duy nhất của Email (cần chưa bị xóa mềm).
 * 2. Bảo vệ XSS: Tự động lọc sạch (sanitize) các thẻ HTML trong Họ và Tên.
 * 3. Bảo mật PII: Mã hóa Số điện thoại bằng AES-256 trước khi lưu vào CSDL.
 * 4. Password Hashing: Sử dụng Bcrypt (Salt rounds = 10).
 * 5. Tương tác người dùng: Gửi Email chào mừng thông qua Background Queue (không chặn luồng đăng ký).
 */
async function registerHandler(req: Request) {
  try {
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return ResponseWrapper.error('Dữ liệu đăng ký không hợp lệ', 400);
    }

    const { email, password, firstName, lastName, dateOfBirth, gender, phone, referralCode } = body;
    const cleanFirstName = stripHtmlTags(firstName || '');
    const cleanLastName = stripHtmlTags(lastName || '');

    // FIX H1: Validate input
    if (!email || !password) {
      return ResponseWrapper.error('Email và mật khẩu là bắt buộc', 400);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return ResponseWrapper.error('Email không hợp lệ', 400);
    }

    if (password.length < 8) {
      return ResponseWrapper.error('Mật khẩu phải có ít nhất 8 ký tự', 400);
    }
    if (
      cleanFirstName.length > REGISTER_NAME_MAX_LENGTH ||
      cleanLastName.length > REGISTER_NAME_MAX_LENGTH
    ) {
      return ResponseWrapper.error('Họ tên không được vượt quá 100 ký tự', 400);
    }
    if (phone && (typeof phone !== 'string' || !/^[0-9+()-\s]{10,15}$/.test(phone))) {
      return ResponseWrapper.error('Số điện thoại không hợp lệ', 400);
    }
    if (dateOfBirth && (typeof dateOfBirth !== 'string' || !isValidDateOnly(dateOfBirth))) {
      return ResponseWrapper.error('Ngày sinh không hợp lệ', 400);
    }
    if (gender && !ALLOWED_GENDERS.has(String(gender))) {
      return ResponseWrapper.error('Giới tính không hợp lệ', 400);
    }

    // Normalize and Check if email hash already exists
    const cleanEmail = normalizeEmail(email);
    const emailHash = hashEmail(cleanEmail);
    const existingUsers = await db
      .select()
      .from(usersTable)
      .where(and(eq(usersTable.emailHash, emailHash), isNull(usersTable.deletedAt)));

    if (existingUsers.length > 0) {
      return ResponseWrapper.error('Email đã được sử dụng', 400);
    }

    // Mã hóa mật khẩu
    const hashedPassword = await bcrypt.hash(password, 12);

    // Initial bonus points for new user (give 50 points if referred)
    const bonusPoints = referralCode ? 50 : 0;

    // Save user with email_hash and email_encrypted
    const [result] = await db.insert(usersTable).values({
      email: '***',
      emailHash,
      emailEncrypted: encrypt(cleanEmail),
      password: hashedPassword,
      firstName: cleanFirstName,
      lastName: cleanLastName,
      phone: '***',
      phoneEncrypted: encrypt(phone || null),
      dateOfBirth: dateOfBirth || null,
      gender: gender || null,
      isActive: 1,
      isEncrypted: 1,
      availablePoints: bonusPoints,
      lifetimePoints: bonusPoints,
    });

    const newUserId = (result as any).insertId;

    // Record referral bonus if present (#19 fix)
    if (referralCode && newUserId) {
      try {
        const { pointTransactions } = await import('@/lib/db/schema');
        await db.insert(pointTransactions).values({
          userId: newUserId,
          points: 50,
          type: 'bonus',
          description: `Thưởng 50.000đ khi đăng ký qua mã giới thiệu (${referralCode})`,
        });
      } catch (err) {
        console.error('Lỗi lưu thưởng giới thiệu:', err);
      }
    }

    // Gửi email chào mừng
    const fullName = [cleanFirstName, cleanLastName].filter(Boolean).join(' ') || 'Member';
    sendWelcomeEmail(email, fullName).catch(console.error);

    return ResponseWrapper.success(null, 'Đăng ký thành công', 201);
  } catch (error) {
    console.error('Lỗi đăng ký:', error);
    return ResponseWrapper.serverError('Đã xảy ra lỗi khi đăng ký', error);
  }
}

export const POST = withRateLimit(registerHandler, {
  tag: 'auth-register',
  limit: 5,
  windowMs: 60 * 1000,
});
