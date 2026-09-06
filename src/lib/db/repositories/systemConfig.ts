import { db } from '@/lib/db/drizzle';
import { systemConfig } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

/**
 * Enterprise System Config Repository
 * Quản lý các cờ tính năng (Feature Flags) và cấu hình hệ thống nâng cao trong bảng systemConfig
 */
export class SystemConfigRepository {
  /**
   * Lấy giá trị cấu hình theo Key
   */
  static async get(key: string, defaultValue: string = ''): Promise<string> {
    try {
      const [record] = await db
        .select({ value: systemConfig.value })
        .from(systemConfig)
        .where(eq(systemConfig.key, key))
        .limit(1);

      return record?.value ?? defaultValue;
    } catch (error) {
      console.error(`[SystemConfigRepository.get] Failed for key ${key}:`, error);
      return defaultValue;
    }
  }

  /**
   * Thiết lập hoặc cập nhật cấu hình theo Key (Upsert)
   */
  static async set(key: string, value: string, description?: string): Promise<boolean> {
    try {
      const [existing] = await db
        .select({ id: systemConfig.id })
        .from(systemConfig)
        .where(eq(systemConfig.key, key))
        .limit(1);

      if (existing) {
        await db
          .update(systemConfig)
          .set({
            value,
            ...(description ? { description } : {}),
            updatedAt: new Date(),
          })
          .where(eq(systemConfig.id, existing.id));
      } else {
        await db.insert(systemConfig).values({
          key,
          value,
          description: description || `Cấu hình ${key}`,
        });
      }
      return true;
    } catch (error) {
      console.error(`[SystemConfigRepository.set] Failed for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Lấy toàn bộ danh sách cấu hình hệ thống
   */
  static async getAll(): Promise<
    Array<{ key: string; value: string | null; description: string | null }>
  > {
    try {
      return await db
        .select({
          key: systemConfig.key,
          value: systemConfig.value,
          description: systemConfig.description,
        })
        .from(systemConfig);
    } catch (error) {
      console.error('[SystemConfigRepository.getAll] Failed:', error);
      return [];
    }
  }
}
