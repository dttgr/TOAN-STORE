import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { executeQuery } from '../db/mysql';

/**
 * Payload chứa thông tin nhúng bên trong chuỗi mã hóa JWT của mỗi người dùng.
 * Các thông tin này sẽ được đính theo Session (Cookie) và gửi lên server mỗi request.
 */
export interface JWTPayload {
  userId: number;
  email: string;
  roleId?: number;
  role: string;

  /**
   * Dấu ấn bảo mật (Security Stamp / Token Version).
   * Dùng để 'đá' lập tức user khỏi mọi thiết bị khi họ Đổi Mật Khẩu,
   * bằng cách update cột token_version ở database lệch đi so với số này.
   */
  tv: number;

  exp: number; // Thời gian hết hạn JWT
}

// [M-04 FIX] JWT_SECRET cho Access Token & Admin Token
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production')
    throw new Error('JWT_SECRET is required in production!');
  return 'dev_fallback_access_secret_not_for_production';
}

// [M-04 FIX] Secret RIÊNG cho Refresh Token — tránh một secret bị lộ ảnh hưởng cả hai loại token
export function getRefreshTokenSecret(): string {
  const secret = process.env.REFRESH_TOKEN_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production')
    throw new Error('REFRESH_TOKEN_SECRET is required in production!');
  // Dev fallback phải KHÁC với JWT_SECRET
  return 'dev_fallback_refresh_secret_not_for_production_different';
}

export const AUTH_TOKEN = 'toan_auth_session';
export const ADMIN_TOKEN = 'toan_admin_session';
export const REFRESH_TOKEN = 'toan_refresh_token';

export function isSecureCookie(): boolean {
  if (process.env.NODE_ENV !== 'production') return false;
  return !!process.env.NEXT_PUBLIC_APP_URL?.startsWith('https://');
}

// Token expiration times
export const ACCESS_TOKEN_EXP = '15m'; // 15 minutes
export const REFRESH_TOKEN_EXP = '7d'; // 7 days

import { eq, and, sql } from 'drizzle-orm';
import { headers } from 'next/headers';
import { db } from '../db/drizzle';
import { adminUsers, roles, settings as settingsTable } from '../db/schema';

import { getClientIp, isIpInWhitelist } from '../security/ip-utils';

/**
 * Helper to check if IP is in whitelist
 */
let cachedWhitelist: string | null = null;
let lastCacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function isIPAllowed() {
  const now = Date.now();

  // Use cached whitelist if valid
  let whitelist = cachedWhitelist;
  if (whitelist === null || now - lastCacheTime > CACHE_TTL) {
    // console.log('[Auth] Fetching IP whitelist from DB...');
    try {
      const s = await db
        .select({ value: settingsTable.value })
        .from(settingsTable)
        .where(eq(settingsTable.key, 'admin_ip_whitelist'))
        .limit(1);

      whitelist = (s[0]?.value as string) || '';
      cachedWhitelist = whitelist;
      lastCacheTime = now;
    } catch (error) {
      console.error('[Auth] Failed to fetch IP whitelist:', error);
      return true; // Fallback to allow
    }
  }

  try {
    const req = { headers: await headers() } as unknown as Request;
    const clientIP = await getClientIp(req);
    return isIpInWhitelist(clientIP, whitelist);
  } catch (error) {
    return true; // Fallback to allow
  }
}

/**
 * Verify and return admin authentication status
 * Used in Server Components and Route Handlers
 * [PERF-02 FIX] Kết quả được cache trong Redis 2 phút để tránh query DB mỗi lần chuyển trang.
 */
export async function checkAdminAuth() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_TOKEN)?.value;

    if (!token) {
      return null;
    }

    const isAllowed = await isIPAllowed();
    if (!isAllowed) {
      console.warn('[Auth] Admin access denied: IP not in whitelist');
      return null;
    }

    const decoded = jwt.verify(token, getJwtSecret()) as JWTPayload;

    // [PERF-02] Check Redis cache first
    const cacheKey = `admin_auth:${decoded.userId}`;
    try {
      const { getRedisConnection } = await import('../redis/redis');
      const redis = getRedisConnection();
      const cached = await redis.get(cacheKey);
      if (cached) {
        const cachedData = JSON.parse(cached);
        // Verify token version from cache matches JWT
        if (typeof decoded.tv !== 'undefined' && decoded.tv !== cachedData.dbTokenVersion) {
          await redis.del(cacheKey);
          return null;
        }
        decoded.roleId = cachedData.roleId;
        decoded.role = cachedData.roleName;
        return decoded;
      }
    } catch {
      // Redis unavailable — fall through to DB query
    }

    const admins = await db
      .select({
        id: adminUsers.id,
        isActive: adminUsers.isActive,
        roleId: adminUsers.roleId,
        roleName: roles.name,
        tokenVersion: adminUsers.tokenVersion,
      })
      .from(adminUsers)
      .leftJoin(roles, eq(adminUsers.roleId, roles.id))
      .where(and(eq(adminUsers.id, decoded.userId), eq(adminUsers.isActive, 1)))
      .limit(1);

    if (admins.length === 0 || !admins[0].isActive) {
      return null;
    }

    const dbTokenVersion = admins[0].tokenVersion ?? 1;
    if (typeof decoded.tv !== 'undefined' && decoded.tv !== dbTokenVersion) {
      return null;
    }

    decoded.roleId = admins[0].roleId ?? undefined;
    decoded.role = admins[0].roleName ?? 'admin';

    // [PERF-02] Store in Redis cache for 2 minutes
    try {
      const { getRedisConnection } = await import('../redis/redis');
      const redis = getRedisConnection();
      await redis.set(
        cacheKey,
        JSON.stringify({
          roleId: admins[0].roleId,
          roleName: admins[0].roleName ?? 'admin',
          dbTokenVersion,
        }),
        'EX',
        120
      );
    } catch {
      // Redis unavailable — continue without cache
    }

    return decoded;
  } catch (error) {
    console.error('[Auth] Admin authentication error:', error);
    return null;
  }
}

// [L-08 FIX] Type cu the cho admin object thay vi 'any'
export interface AdminJWTPayload extends JWTPayload {
  roleId?: number;
  role: string;
}

/**
 * Kiểm tra xác thực + phân quyền trong một lần gọi duy nhất.
 * Dùng trong API routes để thay thế pattern: checkAdminAuth() + hasPermission().
 *
 * @returns admin object nếu hợp lệ, null nếu chưa đăng nhập hoặc không có quyền.
 *
 * Ví dụ sử dụng:
 *   const admin = await requirePermission('write:products');
 *   if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thực hiện hành động này');
 */
export async function requirePermission(
  permissionName: string | string[]
): Promise<JWTPayload | null> {
  const admin = await checkAdminAuth();
  if (!admin) return null;

  // Super Admin bypass — luôn có mọi quyền
  if (admin.role === 'super_admin') return admin;

  const allowed = await hasPermission(admin as AdminJWTPayload, permissionName);
  return allowed ? admin : null;
}

/**
 * Kiem tra neu admin co quyen cu the
 */
export async function hasPermission(
  admin: AdminJWTPayload | null,
  permissionName: string | string[]
): Promise<boolean> {
  if (!admin || !admin.roleId) return false;

  // Super Admin always has all permissions
  if (admin.role === 'super_admin') return true;

  try {
    const { rolePermissions, permissions: permissionsTable } = await import('../db/schema');

    const permissionNames = Array.isArray(permissionName) ? permissionName : [permissionName];

    const result = await db
      .select({ id: permissionsTable.id })
      .from(permissionsTable)
      .innerJoin(rolePermissions, eq(rolePermissions.permissionId, permissionsTable.id))
      .where(
        and(
          eq(rolePermissions.roleId, admin.roleId),
          sql`${permissionsTable.name} IN (${permissionNames})`
        )
      )
      .limit(1);

    return result.length > 0;
  } catch (error) {
    console.error('Permission check failed:', error);
    return false;
  }
}

/**
 * Xác minh tính hợp lệ của Token JWT gửi lên từ Cookie người dùng phổ thông (Customer).
 * Chức năng bảo mật quan trọng:
 * 1. Giải mã JWT bằng Secret Key.
 * 2. So sánh `token_version` (tv) trong JWT với `token_version` trong Database.
 * => Ngăn chặn Token bị lộ lọt tiếp tục sử dụng sau khi chủ tài khoản đổi lại Mật Khẩu.
 */
export async function verifyAuth() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_TOKEN)?.value;

    if (!token) return null;

    const decoded = jwt.verify(token, getJwtSecret()) as JWTPayload;

    // Ensure decoded has token version
    if (typeof decoded.tv === 'undefined') return null;

    // DB Verification for active status AND token version
    const users = (await executeQuery(
      'SELECT id, is_active, token_version FROM users WHERE id = ? AND is_banned = 0 AND deleted_at IS NULL',
      [decoded.userId]
    )) as any[];

    if (users.length === 0 || !users[0].is_active) {
      return null;
    }

    // Security check: Verify token version matches database
    if (decoded.tv !== users[0].token_version) {
      return null;
    }

    return decoded;
  } catch (error) {
    return null;
  }
}

/**
 * Cấp mới mã Token truy cập ngắn hạn (Access Token).
 * Thường có hiệu lực trong 15 phút, dùng để xác thực các request API.
 */
export function generateAccessToken(payload: Partial<JWTPayload>): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: ACCESS_TOKEN_EXP });
}

/**
 * Cấp mới mã Token làm mới dài hạn (Refresh Token).
 * [M-04 FIX] Dùng REFRESH_TOKEN_SECRET riêng — độc lập với JWT_SECRET.
 * Nếu một secret bị lộ, loại token kia vẫn an toàn.
 */
export function generateRefreshToken(payload: Partial<JWTPayload>): string {
  return jwt.sign(payload, getRefreshTokenSecret(), { expiresIn: REFRESH_TOKEN_EXP });
}

/**
 * Xác minh tính hợp lệ của Refresh Token.
 * [M-04 FIX] Verify bằng REFRESH_TOKEN_SECRET riêng.
 */
export function verifyRefreshToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, getRefreshTokenSecret()) as JWTPayload;
  } catch (error) {
    return null;
  }
}
