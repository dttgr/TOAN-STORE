import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { db } from '@/lib/db/drizzle';
import { adminUsers, roles, rolePermissions, permissions, siteSettings } from '@/lib/db/schema';
import { eq, and, or, sql } from 'drizzle-orm';
import { decrypt, hashEmail } from '@/lib/security/encryption';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { getRedisConnection } from '@/lib/redis/redis';
import { verifyTOTPToken } from '@/lib/auth/totp';
import { sendEmail, wrapEmailHtml } from '@/lib/mail/mail';

export interface BotStaffSession {
  adminId: number;
  username: string;
  email: string;
  fullName: string;
  roleId: number;
  roleName: string;
  permissions: string[];
  loggedInAt: number;
  expiresAt: number;
}

export type StaffSession = BotStaffSession;

export interface PendingBotStaff2FA {
  adminId: number;
  username: string;
  email: string;
  fullName: string;
  roleId: number;
  roleName: string;
  permissions: string[];
  twoFactorType: 'totp' | 'email';
  twoFactorSecret?: string | null;
  attempts: number;
  createdAt: number;
}

export interface BotStaffLoginResult {
  success: boolean;
  message: string;
  session?: BotStaffSession;
  requires2FA?: boolean;
  twoFactorType?: 'totp' | 'email';
  email?: string;
  fullName?: string;
}

// Lưu trữ trạng thái chờ 2FA (RAM + Redis, thời hạn 5 phút)
const pending2FAMap = new Map<string, { data: PendingBotStaff2FA; expiresAt: number }>();
const PENDING_2FA_DURATION_MS = 5 * 60 * 1000; // 5 phút

export async function savePendingStaff2FA(
  chatId: string | number,
  data: PendingBotStaff2FA
): Promise<void> {
  const key = String(chatId);
  const expiresAt = Date.now() + PENDING_2FA_DURATION_MS;
  pending2FAMap.set(key, { data, expiresAt });

  try {
    const redis = getRedisConnection();
    await redis.set(`pending_bot_2fa:${key}`, JSON.stringify(data), 'EX', 300);
  } catch (err) {
    console.error('[Bot Auth] Redis save pending 2FA error:', err);
  }
}

export async function getPendingStaff2FA(
  chatId: string | number
): Promise<PendingBotStaff2FA | null> {
  const key = String(chatId);

  // 1. Kiểm tra RAM cache
  const cached = pending2FAMap.get(key);
  if (cached) {
    if (Date.now() > cached.expiresAt) {
      pending2FAMap.delete(key);
    } else {
      return cached.data;
    }
  }

  // 2. Fallback tới Redis
  try {
    const redis = getRedisConnection();
    const raw = await redis.get(`pending_bot_2fa:${key}`);
    if (raw) {
      const parsed: PendingBotStaff2FA = JSON.parse(raw);
      pending2FAMap.set(key, { data: parsed, expiresAt: Date.now() + 300000 });
      return parsed;
    }
  } catch (err) {
    console.error('[Bot Auth] Redis get pending 2FA error:', err);
  }

  return null;
}

export async function hasPendingStaff2FA(chatId: string | number): Promise<boolean> {
  const pending = await getPendingStaff2FA(chatId);
  return !!pending;
}

export async function clearPendingStaff2FA(chatId: string | number): Promise<void> {
  const key = String(chatId);
  pending2FAMap.delete(key);
  try {
    const redis = getRedisConnection();
    await redis.del(`pending_bot_2fa:${key}`);
  } catch (err) {
    console.error('[Bot Auth] Redis clear pending 2FA error:', err);
  }
}

// Lưu trữ Session trong RAM kết hợp CSDL (Thời hạn 24 giờ)
const sessionMap = new Map<string, BotStaffSession>();
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

function getSessionDbKey(chatId: string | number): string {
  return `telegram_session:${chatId}`;
}

async function saveSessionToDb(key: string, session: BotStaffSession): Promise<void> {
  try {
    const dbKey = getSessionDbKey(key);
    const jsonValue = JSON.stringify(session);
    const [existing] = await db
      .select({ key: siteSettings.key })
      .from(siteSettings)
      .where(eq(siteSettings.key, dbKey))
      .limit(1);

    if (existing) {
      await db
        .update(siteSettings)
        .set({ value: jsonValue, description: `Telegram Bot Session for Chat ID ${key}` })
        .where(eq(siteSettings.key, dbKey));
    } else {
      await db.insert(siteSettings).values({
        key: dbKey,
        value: jsonValue,
        valueType: 'json',
        description: `Telegram Bot Session for Chat ID ${key}`,
      });
    }
  } catch (err) {
    console.error('[Bot Auth] Failed to save session to DB:', err);
  }
}

async function deleteSessionFromDb(key: string): Promise<void> {
  try {
    const dbKey = getSessionDbKey(key);
    await db.delete(siteSettings).where(eq(siteSettings.key, dbKey));
  } catch (err) {
    console.error('[Bot Auth] Failed to delete session from DB:', err);
  }
}

// Track last active verification timestamp to optimize DB queries (60s cache)
const lastVerifiedMap = new Map<number, number>();

async function isAdminUserActive(adminId: number): Promise<boolean> {
  const now = Date.now();
  const lastVerified = lastVerifiedMap.get(adminId) || 0;
  if (now - lastVerified < 60 * 1000) {
    return true; // Verified within 60s
  }

  try {
    const [admin] = await db
      .select({ isActive: adminUsers.isActive, deletedAt: adminUsers.deletedAt })
      .from(adminUsers)
      .where(eq(adminUsers.id, adminId))
      .limit(1);

    if (!admin || admin.isActive !== 1 || admin.deletedAt !== null) {
      lastVerifiedMap.delete(adminId);
      return false;
    }

    lastVerifiedMap.set(adminId, now);
    return true;
  } catch (err) {
    console.error('[Bot Auth] Failed to verify admin user active status:', err);
    return true;
  }
}

/**
 * Lấy phiên đăng nhập hiện tại của Chat ID (RAM cache + CSDL fallback)
 */
export async function getStaffSession(chatId: string | number): Promise<BotStaffSession | null> {
  const key = String(chatId);
  const cached = sessionMap.get(key);

  if (cached) {
    // Kiểm tra hết hạn
    if (Date.now() > cached.expiresAt) {
      sessionMap.delete(key);
      await deleteSessionFromDb(key);
      return null;
    }

    // Kiểm tra trạng thái kích hoạt của tài khoản trong CSDL
    const active = await isAdminUserActive(cached.adminId);
    if (!active) {
      sessionMap.delete(key);
      await deleteSessionFromDb(key);
      return null;
    }

    return cached;
  }

  // Fallback: Tìm trong CSDL MySQL (bảng siteSettings)
  try {
    const dbKey = getSessionDbKey(chatId);
    const [row] = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, dbKey))
      .limit(1);

    if (row && row.value) {
      const session: BotStaffSession =
        typeof row.value === 'string' ? JSON.parse(row.value) : row.value;

      if (session && session.expiresAt && Date.now() < session.expiresAt) {
        const active = await isAdminUserActive(session.adminId);
        if (!active) {
          await deleteSessionFromDb(key);
          return null;
        }

        sessionMap.set(key, session);
        return session;
      } else {
        await deleteSessionFromDb(key);
      }
    }
  } catch (err) {
    console.error('[Bot Auth] Error reading session from DB:', err);
  }

  return null;
}

/**
 * Đăng nhập nhân viên trên Telegram Bot
 */
export async function loginStaff(
  chatId: string | number,
  identifier: string,
  passwordPlain: string
): Promise<BotStaffLoginResult> {
  const trimmedId = identifier.trim();
  const trimmedPass = passwordPlain.trim();

  if (!trimmedId || !trimmedPass) {
    return {
      success: false,
      message:
        'Vui lòng cung cấp đầy đủ tên đăng nhập/email và mật khẩu.\nCú pháp: /login <tài_khoản> <mật_khẩu>',
    };
  }

  try {
    const isEmail = trimmedId.includes('@');
    const emailHash = isEmail ? hashEmail(trimmedId.toLowerCase()) : null;

    // Tìm trong bảng admin_users
    const [admin] = await db
      .select({
        id: adminUsers.id,
        username: adminUsers.username,
        email: adminUsers.email,
        emailEncrypted: adminUsers.emailEncrypted,
        emailHash: adminUsers.emailHash,
        password: adminUsers.password,
        fullName: adminUsers.fullName,
        roleId: adminUsers.roleId,
        isActive: adminUsers.isActive,
        failedLoginAttempts: adminUsers.failedLoginAttempts,
        lockoutUntil: adminUsers.lockoutUntil,
        twoFactorEnabled: adminUsers.twoFactorEnabled,
        twoFactorType: adminUsers.twoFactorType,
        twoFactorSecret: adminUsers.twoFactorSecret,
      })
      .from(adminUsers)
      .where(
        and(
          or(
            eq(adminUsers.username, trimmedId),
            emailHash ? eq(adminUsers.emailHash, emailHash) : sql`0=1`,
            eq(adminUsers.email, trimmedId)
          ),
          eq(adminUsers.isActive, 1)
        )
      )
      .limit(1);

    if (!admin) {
      await logAdminAction(0, 'BOT_LOGIN_FAILED_NOT_FOUND', 'telegram_bot', String(chatId), null, {
        identifier: trimmedId,
        reason: 'User not found or inactive',
      });
      return {
        success: false,
        message: 'Tài khoản không tồn tại hoặc đã bị vô hiệu hóa trong hệ thống quản trị.',
      };
    }

    // Kiểm tra khóa tài khoản (Lockout)
    if (admin.lockoutUntil && new Date(admin.lockoutUntil) > new Date()) {
      const waitMins = Math.ceil((new Date(admin.lockoutUntil).getTime() - Date.now()) / 60000);
      return {
        success: false,
        message: `Tài khoản tạm thời bị khóa do nhập sai nhiều lần. Vui lòng thử lại sau ${waitMins} phút.`,
      };
    }

    // So khớp mật khẩu với bcrypt
    const isMatch = await bcrypt.compare(trimmedPass, admin.password || '');

    if (!isMatch) {
      const attempts = (admin.failedLoginAttempts || 0) + 1;
      const updateData: any = { failedLoginAttempts: attempts };
      if (attempts >= 5) {
        updateData.lockoutUntil = new Date(Date.now() + 15 * 60 * 1000);
      }
      await db.update(adminUsers).set(updateData).where(eq(adminUsers.id, admin.id));

      await logAdminAction(
        admin.id,
        'BOT_LOGIN_FAILED_WRONG_PASSWORD',
        'telegram_bot',
        String(chatId),
        null,
        { attempts }
      );

      return {
        success: false,
        message: `Mật khẩu không chính xác! Bạn còn ${Math.max(0, 5 - attempts)} lần thử trước khi tài khoản bị khóa 15 phút.`,
      };
    }

    // Reset failed login attempts khi thành công
    if (admin.failedLoginAttempts && admin.failedLoginAttempts > 0) {
      await db
        .update(adminUsers)
        .set({ failedLoginAttempts: 0, lockoutUntil: null })
        .where(eq(adminUsers.id, admin.id));
    }

    // Truy vấn Vai trò & Quyền hạn thực tế
    let roleName = 'staff';
    let permissionList: string[] = [];

    if (admin.roleId) {
      const [roleRow] = await db
        .select({ id: roles.id, name: roles.name })
        .from(roles)
        .where(eq(roles.id, admin.roleId))
        .limit(1);

      if (roleRow) {
        roleName = roleRow.name;
      }

      // Nếu là Super Admin hoặc Admin thì cấp toàn quyền
      if (
        roleName === 'super_admin' ||
        roleName === 'admin' ||
        admin.roleId === 4 ||
        admin.roleId === 3
      ) {
        permissionList = ['*'];
      } else {
        const perms = await db
          .select({ name: permissions.name })
          .from(rolePermissions)
          .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
          .where(eq(rolePermissions.roleId, admin.roleId));

        permissionList = perms.map((p) => p.name);
      }
    }

    // Giải mã email thực tế của tài khoản nhân viên (đảm bảo không bị lộ hoặc dính mask '***')
    let resolvedEmail = isEmail ? trimmedId.toLowerCase() : '';
    if (!resolvedEmail && admin.emailEncrypted) {
      try {
        resolvedEmail = decrypt(admin.emailEncrypted);
      } catch (e) {
        console.warn('[Bot Auth] Decrypt email failed:', e);
      }
    }
    if (!resolvedEmail || resolvedEmail === '***') {
      resolvedEmail =
        admin.email && admin.email !== '***' ? admin.email : `${admin.username}@toanstore.com`;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // KIỂM TRA BẢO MẬT 2 BƯỚC (2FA) CHO TÀI KHOẢN ADMIN TRÊN TELEGRAM BOT
    // ─────────────────────────────────────────────────────────────────────────
    if (admin.twoFactorEnabled === 1) {
      const twoFactorType: 'totp' | 'email' = admin.twoFactorType === 'totp' ? 'totp' : 'email';

      const pendingData: PendingBotStaff2FA = {
        adminId: admin.id,
        username: admin.username,
        email: resolvedEmail,
        fullName: admin.fullName || admin.username,
        roleId: admin.roleId || 6,
        roleName,
        permissions: permissionList,
        twoFactorType,
        twoFactorSecret: admin.twoFactorSecret,
        attempts: 0,
        createdAt: Date.now(),
      };

      // Lưu trạng thái chờ 2FA (TTL 5 phút)
      await savePendingStaff2FA(chatId, pendingData);

      // Nếu là xác thực qua Email OTP: sinh mã và gửi mail
      if (twoFactorType === 'email') {
        const otp = crypto.randomInt(100000, 999999).toString();
        try {
          const redis = getRedisConnection();
          await redis.set(`otp:admin_login:${admin.id}`, otp, 'EX', 300);
        } catch (rErr) {
          console.error('[Bot Auth] Failed to save email OTP to Redis:', rErr);
        }

        const html = wrapEmailHtml(
          'Mã xác thực Telegram Bot - TOAN Store',
          'lock',
          `
          <p>Xin chào <strong class="text-highlight">${admin.fullName || admin.username},</strong></p>
          <p>Bạn vừa thực hiện đăng nhập vào Telegram Bot Quản Trị TOAN Store. Đây là mã xác thực 2 bước của bạn:</p>
          <div class="box">
            <p>Mã xác thực OTP</p>
            <h2 style="letter-spacing: 8px;">${otp}</h2>
          </div>
          <div class="note-box">
            <p class="note-title">Lưu ý quan trọng:</p>
            <ul class="note-list">
              <li>Mã này có hiệu lực trong vòng <strong>5 phút</strong>.</li>
              <li>Bạn có thể nhập trên Telegram: <code>/otp ${otp}</code> hoặc chỉ cần gõ <code>${otp}</code>.</li>
              <li>Tuyệt đối không chia sẻ mã này cho bất kỳ ai khác.</li>
            </ul>
          </div>
        `
        );

        sendEmail({
          to: resolvedEmail,
          subject: `[Bảo Mật] Mã xác thực 2 bước Telegram Bot: ${otp}`,
          html,
        }).catch((mErr) => {
          console.error('[Bot Auth] Failed to send 2FA email:', mErr);
        });
      }

      // Ghi nhật ký bảo mật Audit Log
      try {
        await logAdminAction(
          admin.id,
          'BOT_STAFF_2FA_CHALLENGE_ISSUED',
          'telegram_bot',
          String(chatId),
          null,
          {
            fullName: admin.fullName || admin.username,
            role: roleName,
            twoFactorType,
            platform: 'Telegram Client',
          }
        );
      } catch (auditErr) {
        console.warn('[Bot Auth] Failed to log 2FA challenge audit:', auditErr);
      }

      return {
        success: true,
        requires2FA: true,
        twoFactorType,
        email: resolvedEmail,
        fullName: admin.fullName || admin.username,
        message:
          twoFactorType === 'totp'
            ? 'Tài khoản yêu cầu xác thực 2 bước bằng ứng dụng Google Authenticator (TOTP).'
            : `Tài khoản yêu cầu xác thực 2 bước qua Email. Mã OTP đã được gửi về ${resolvedEmail.replace(/(.{2})(.*)(@.*)/, '$1***$3')}.`,
      };
    }

    // Nếu không bật 2FA: Cấp session ngay lập tức
    const session: BotStaffSession = {
      adminId: admin.id,
      username: admin.username,
      email: resolvedEmail,
      fullName: admin.fullName || admin.username,
      roleId: admin.roleId || 6,
      roleName,
      permissions: permissionList,
      loggedInAt: Date.now(),
      expiresAt: Date.now() + SESSION_DURATION_MS,
    };

    sessionMap.set(String(chatId), session);
    await saveSessionToDb(String(chatId), session);

    // GHI NHẬT KÝ THAO TÁC LÊN TRANG ADMIN AUDIT LOGS
    await logAdminAction(
      admin.id,
      'BOT_STAFF_LOGIN_SUCCESS',
      'telegram_bot',
      String(chatId),
      null,
      {
        fullName: session.fullName,
        role: session.roleName,
        permissions: session.permissions.includes('*') ? ['*'] : session.permissions,
        platform: 'Telegram Client',
      }
    );

    return {
      success: true,
      message: 'Đăng nhập thành công!',
      session,
    };
  } catch (err: any) {
    console.error('[Bot Auth] Login error:', err);
    return {
      success: false,
      message: `Lỗi xác thực hệ thống: ${err.message}`,
    };
  }
}

/**
 * Xác thực mã OTP 2FA cho nhân viên trên Telegram Bot
 */
export async function verifyStaff2FA(
  chatId: string | number,
  otpRaw: string
): Promise<{ success: boolean; message: string; session?: BotStaffSession }> {
  const key = String(chatId);
  const otp = otpRaw.trim();

  if (!/^\d{6}$/.test(otp)) {
    return {
      success: false,
      message:
        'Mã xác thực OTP không hợp lệ. Vui lòng nhập đúng 6 chữ số (Ví dụ: 458921 hoặc /otp 458921).',
    };
  }

  const pending = await getPendingStaff2FA(chatId);
  if (!pending) {
    return {
      success: false,
      message:
        'Không tìm thấy phiên chờ xác thực 2FA hoặc phiên đã hết hạn (5 phút).\nVui lòng đăng nhập lại.',
    };
  }

  // Chống brute-force: tối đa 5 lần thử
  if (pending.attempts >= 5) {
    await clearPendingStaff2FA(chatId);
    return {
      success: false,
      message:
        'Bạn đã nhập sai mã OTP quá 5 lần. Phiên xác thực bị hủy vì lý do bảo mật. Vui lòng đăng nhập lại.',
    };
  }

  let isValid = false;

  if (pending.twoFactorType === 'totp') {
    if (!pending.twoFactorSecret) {
      return {
        success: false,
        message: 'Tài khoản chưa được thiết lập khóa bảo mật Authenticator trong hệ thống.',
      };
    }

    try {
      // Chống Replay Attack (Mã TOTP chỉ dùng 1 lần trong 90 giây)
      const redis = getRedisConnection();
      const replayKey = `used_totp:${pending.adminId}:${otp}`;
      const isReplay = await redis.get(replayKey);
      if (isReplay) {
        return {
          success: false,
          message: 'Mã OTP này đã được sử dụng. Vui lòng chờ mã mới trên ứng dụng Authenticator.',
        };
      }

      const decryptedSecret = decrypt(pending.twoFactorSecret);
      isValid = verifyTOTPToken(otp, decryptedSecret);

      if (isValid) {
        await redis.set(replayKey, '1', 'EX', 90);
      }
    } catch (err) {
      console.error('[Bot Auth] TOTP verify error:', err);
      isValid = false;
    }
  } else {
    // Email OTP
    try {
      const redis = getRedisConnection();
      const emailOtpKey = `otp:admin_login:${pending.adminId}`;
      const storedOtp = await redis.get(emailOtpKey);

      if (storedOtp && storedOtp === otp) {
        isValid = true;
        await redis.del(emailOtpKey);
      }
    } catch (err) {
      console.error('[Bot Auth] Email OTP verify error:', err);
      isValid = false;
    }
  }

  if (!isValid) {
    pending.attempts += 1;
    await savePendingStaff2FA(chatId, pending);
    const left = Math.max(0, 5 - pending.attempts);
    return {
      success: false,
      message: `Mã OTP không chính xác hoặc đã hết hạn! Bạn còn ${left} lần thử.`,
    };
  }

  // Xác thực thành công: Dọn dẹp trạng thái pending
  await clearPendingStaff2FA(chatId);

  // Khởi tạo phiên làm việc chính thức (24h)
  const session: BotStaffSession = {
    adminId: pending.adminId,
    username: pending.username,
    email: pending.email,
    fullName: pending.fullName,
    roleId: pending.roleId,
    roleName: pending.roleName,
    permissions: pending.permissions,
    loggedInAt: Date.now(),
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };

  sessionMap.set(key, session);
  await saveSessionToDb(key, session);

  // Ghi nhật ký bảo mật Audit Log
  try {
    await logAdminAction(
      pending.adminId,
      'BOT_STAFF_2FA_LOGIN_SUCCESS',
      'telegram_bot',
      key,
      null,
      {
        fullName: session.fullName,
        role: session.roleName,
        twoFactorType: pending.twoFactorType,
        permissions: session.permissions.includes('*') ? ['*'] : session.permissions,
        platform: 'Telegram Client',
      }
    );
  } catch (auditErr) {
    console.warn('[Bot Auth] Failed to log 2FA success audit:', auditErr);
  }

  return {
    success: true,
    message: 'Xác thực 2 bước thành công!',
    session,
  };
}

/**
 * Đăng xuất khỏi Bot
 */
export async function logoutStaff(chatId: string | number): Promise<boolean> {
  const key = String(chatId);
  const session = await getStaffSession(chatId);

  if (session) {
    await logAdminAction(session.adminId, 'BOT_STAFF_LOGOUT', 'telegram_bot', key, null, {
      email: session.email,
      fullName: session.fullName,
    });
  }

  sessionMap.delete(key);
  await deleteSessionFromDb(key);
  return !!session;
}

/**
 * Kiểm tra xem phiên nhân viên có quyền thực hiện hành động này không (RBAC)
 */
export function hasStaffPermission(
  session: BotStaffSession | null,
  requiredPerms: string | string[]
): boolean {
  if (!session) return false;

  // Super Admin bypass
  if (
    session.roleName === 'super_admin' ||
    session.roleName === 'admin' ||
    session.roleId === 4 ||
    session.roleId === 3 ||
    session.permissions.includes('*') ||
    session.permissions.includes('all')
  ) {
    return true;
  }

  const checkList = Array.isArray(requiredPerms) ? requiredPerms : [requiredPerms];

  return checkList.some((p) => session.permissions.includes(p));
}

/**
 * Ghi nhật ký hành động nghiệp vụ thực hiện qua Bot vào CSDL Admin
 */
export async function logBotOperation(
  session: BotStaffSession,
  action: string,
  entityType: string,
  entityId?: string | number | null,
  details: any = {}
) {
  try {
    const refId = entityId != null ? String(entityId) : null;

    await logAdminAction(session.adminId, action, entityType, refId, details.oldValues || null, {
      ...details,
      referenceString: typeof entityId === 'string' ? entityId : details.orderNumber || undefined,
      operatedBy: session.fullName,
      operatorRole: session.roleName,
      channel: 'Telegram Bot',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Bot Auth] Failed to log bot operation:', err);
  }
}

/**
 * Lấy danh sách các Chat ID của nhân viên đang ĐĂNG NHẬP HỢP LỆ và ĐƯỢC CẤP QUYỀN phù hợp
 * Nếu chưa đăng nhập hoặc không có quyền thì tuyệt đối KHÔNG nhận được thông báo
 */
export async function getActiveStaffChatIds(
  requiredPermissions?: string | string[]
): Promise<string[]> {
  const activeChatIds = new Set<string>();
  const now = Date.now();

  try {
    // 1. Quét toàn bộ session lưu trong CSDL MySQL (siteSettings)
    const sessionRows = await db
      .select({
        key: siteSettings.key,
        value: siteSettings.value,
      })
      .from(siteSettings)
      .where(sql`${siteSettings.key} LIKE 'telegram_session:%'`);

    for (const row of sessionRows) {
      if (!row.value) continue;
      const chatId = row.key.replace('telegram_session:', '').trim();
      if (!chatId) continue;

      let session: BotStaffSession | null = null;
      try {
        session = typeof row.value === 'string' ? JSON.parse(row.value) : row.value;
      } catch {
        continue;
      }

      if (!session || !session.expiresAt) continue;

      // Nếu session đã hết hạn thì dọn dẹp
      if (now > session.expiresAt) {
        sessionMap.delete(chatId);
        await deleteSessionFromDb(chatId);
        continue;
      }

      // Kiểm tra xem tài khoản nhân viên trong bảng admin_users có còn active không
      const [admin] = await db
        .select({ id: adminUsers.id, isActive: adminUsers.isActive })
        .from(adminUsers)
        .where(eq(adminUsers.id, session.adminId))
        .limit(1);

      if (!admin || admin.isActive !== 1) {
        // Tài khoản đã bị khóa hoặc xóa trên hệ thống
        sessionMap.delete(chatId);
        await deleteSessionFromDb(chatId);
        continue;
      }

      // Kiểm tra quyền hạn (RBAC) nếu có yêu cầu
      if (requiredPermissions && !hasStaffPermission(session, requiredPermissions)) {
        continue;
      }

      activeChatIds.add(chatId);
    }
  } catch (err) {
    console.error('[Bot Auth] Error getting active staff chat IDs from DB:', err);
  }

  // 2. Đồng bộ thêm từ RAM sessionMap nếu có
  for (const [chatId, session] of sessionMap.entries()) {
    if (!activeChatIds.has(chatId)) {
      if (now <= session.expiresAt) {
        if (!requiredPermissions || hasStaffPermission(session, requiredPermissions)) {
          activeChatIds.add(chatId);
        }
      }
    }
  }

  return Array.from(activeChatIds);
}
