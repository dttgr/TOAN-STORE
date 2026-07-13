import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { siteSettings, externalApiKeys } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { invalidateCache } from '@/lib/redis/cache';

const SYSTEM_KEYS = [
  'GEMINI_API_KEY',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'SEPAY_WEBHOOK_SECRET',
  'CRON_SECRET',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'FACEBOOK_APP_ID',
  'FACEBOOK_APP_SECRET',
];

function isSecretKey(key: string): boolean {
  const lowerKey = key.toLowerCase();
  return lowerKey.includes('secret') || lowerKey.includes('key') || lowerKey.includes('token');
}

function maskValue(key: string, value: string): string {
  if (!value) return '';
  if (isSecretKey(key)) {
    if (value.length > 10) {
      return `${value.substring(0, 6)}...${value.substring(value.length - 4)}`;
    }
    return '********';
  }
  return value;
}

/**
 * GET: Lấy cấu hình các API keys hệ thống và danh sách API Keys đối tác.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:api_keys');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem cấu hình bảo mật');

    // 1. Lấy cấu hình ghi đè từ DB
    const dbSettings = await db.select().from(siteSettings).where(
      and()
      // chỉ lấy những key nằm trong danh sách quản lý của chúng ta
      // sử dụng filter tay hoặc db query
    );

    const dbMap = new Map<string, string>();
    dbSettings.forEach((s) => {
      if (s.value !== null && s.value !== undefined) {
        dbMap.set(s.key, typeof s.value === 'object' ? JSON.stringify(s.value) : String(s.value));
      }
    });

    // 2. Map kết quả hệ thống keys
    const systemKeysData = SYSTEM_KEYS.map((key) => {
      const dbValue = dbMap.get(key) || '';
      const envValue = process.env[key] || '';

      const hasOverride = dbValue.trim().length > 0;
      const activeValue = hasOverride ? dbValue : envValue;
      const isConfigured = activeValue.trim().length > 0;

      return {
        key,
        isConfigured,
        source: hasOverride ? 'database' : 'env',
        displayValue: isConfigured ? maskValue(key, activeValue) : 'Chưa cấu hình',
        isOverride: hasOverride,
      };
    });

    // 3. Lấy danh sách API Keys bên thứ ba
    const externalKeys = await db
      .select({
        id: externalApiKeys.id,
        name: externalApiKeys.name,
        prefix: externalApiKeys.prefix,
        scopes: externalApiKeys.scopes,
        status: externalApiKeys.status,
        expiresAt: externalApiKeys.expiresAt,
        lastUsedAt: externalApiKeys.lastUsedAt,
        createdAt: externalApiKeys.createdAt,
      })
      .from(externalApiKeys)
      .orderBy(externalApiKeys.createdAt);

    return ResponseWrapper.success({
      systemKeys: systemKeysData,
      externalKeys,
    });
  } catch (error) {
    console.error('[API Keys GET] Error:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

/**
 * PUT: Lưu/Cập nhật ghi đè các API keys hệ thống.
 */
export async function PUT(request: NextRequest) {
  try {
    const admin = await requirePermission('write:api_keys');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền sửa cấu hình bảo mật');

    const body = await request.json();
    const { key, value } = body; // Nhận lẻ từng key để cập nhật hoặc map hàng loạt

    if (!key || !SYSTEM_KEYS.includes(key)) {
      return ResponseWrapper.error('Key không hợp lệ hoặc không được hỗ trợ', 400);
    }

    // Nếu giá trị gửi lên bắt đầu bằng format mask hoặc là placeholder, tức là không đổi
    if (value === '***' || value.includes('...') || (isSecretKey(key) && value === '********')) {
      return ResponseWrapper.success(null, 'Không có thay đổi');
    }

    const [existing] = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, key))
      .limit(1);

    const stringValue = value ? String(value).trim() : '';

    if (existing) {
      if (stringValue === '') {
        // Xóa ghi đè để fallback về env
        await db.delete(siteSettings).where(eq(siteSettings.key, key));
        await invalidateCache('settings:' + key).catch(() => undefined);

        await logAdminAction(
          admin.userId,
          'DELETE_SETTING_OVERRIDE',
          'site_settings',
          existing.id,
          { [key]: existing.value },
          null,
          request
        );
      } else {
        await db.update(siteSettings).set({ value: stringValue }).where(eq(siteSettings.key, key));
        await invalidateCache('settings:' + key).catch(() => undefined);

        await logAdminAction(
          admin.userId,
          'UPDATE_SETTING_OVERRIDE',
          'site_settings',
          existing.id,
          { [key]: existing.value },
          { [key]: stringValue },
          request
        );
      }
    } else {
      if (stringValue !== '') {
        const [insertResult] = await db.insert(siteSettings).values({
          key,
          value: stringValue,
          valueType: 'string',
          description: `Ghi đè cấu hình bảo mật động cho ${key}`,
        });
        await invalidateCache('settings:' + key).catch(() => undefined);

        await logAdminAction(
          admin.userId,
          'CREATE_SETTING_OVERRIDE',
          'site_settings',
          insertResult.insertId,
          null,
          { [key]: stringValue },
          request
        );
      }
    }

    return ResponseWrapper.success(null, 'Cập nhật cấu hình thành công');
  } catch (error) {
    console.error('[API Keys PUT] Error:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
