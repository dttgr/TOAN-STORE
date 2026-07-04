import { db } from '@/lib/db/drizzle';
import { siteSettings } from '@/lib/db/schema';
import { eq, inArray } from 'drizzle-orm';

/**
 * Lấy cấu hình hệ thống động.
 * Kiểm tra xem có giá trị ghi đè (override) trong bảng `site_settings` hay không,
 * nếu không có hoặc rỗng thì fall back về `process.env[key]`.
 *
 * @param key Tên của biến môi trường (ví dụ: GEMINI_API_KEY)
 * @returns Giá trị cấu hình dưới dạng string
 */
export async function getSystemSetting(key: string): Promise<string> {
  try {
    const [row] = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, key))
      .limit(1);

    if (row && typeof row.value === 'string' && row.value.trim().length > 0) {
      return row.value.trim();
    }
    // Hỗ trợ trường hợp lưu trữ JSON string hoặc raw value
    if (row && row.value !== null && row.value !== undefined) {
      const val = typeof row.value === 'object' ? JSON.stringify(row.value) : String(row.value);
      if (val.trim().length > 0) return val.trim();
    }
  } catch (error) {
    console.error(`[config-helper] Lỗi lấy setting từ DB cho key ${key}:`, error);
  }

  // Fall back to environment variable
  return process.env[key] || '';
}

/**
 * Lấy hàng loạt cấu hình hệ thống bằng cách thực hiện một câu query duy nhất.
 *
 * @param keys Danh sách các keys cần lấy
 * @returns Object map từ key sang value
 */
export async function getMultipleSettings(keys: string[]): Promise<Record<string, string>> {
  const result: Record<string, string> = {};

  // Điền trước giá trị từ env
  keys.forEach((key) => {
    result[key] = process.env[key] || '';
  });

  try {
    const rows = await db
      .select({ key: siteSettings.key, value: siteSettings.value })
      .from(siteSettings)
      .where(inArray(siteSettings.key, keys));

    rows.forEach((row) => {
      if (row.value !== null && row.value !== undefined) {
        let val = '';
        if (typeof row.value === 'string') {
          val = row.value.trim();
        } else if (typeof row.value === 'object') {
          val = JSON.stringify(row.value);
        } else {
          val = String(row.value).trim();
        }

        if (val.length > 0) {
          result[row.key] = val;
        }
      }
    });
  } catch (error) {
    console.error('[config-helper] Lỗi lấy nhiều settings từ DB:', error);
  }

  return result;
}
