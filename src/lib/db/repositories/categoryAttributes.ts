import { db } from '@/lib/db/drizzle';
import { categoryAttributes } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import {
  CATEGORY_PRESETS,
  CategoryPresetConfig,
  detectCategoryPreset,
} from '@/lib/constants/categoryPresets';

export { CATEGORY_PRESETS, type CategoryPresetConfig, detectCategoryPreset };

export interface CategoryAttributeData {
  categoryId: number;
  name: string;
  type?: 'text' | 'number' | 'select' | 'boolean';
  isFilterable?: number;
  isRequired?: number;
  options?: any;
}

/**
 * Category Attributes Repository (EAV Model)
 * Quản lý các thuộc tính đặc thù lưu trực tiếp trong CSDL MySQL `category_attributes`
 */
export class CategoryAttributesRepository {
  /**
   * Lấy danh sách thuộc tính động đã lưu trong CSDL của 1 danh mục
   */
  static async getByCategoryId(categoryId: number) {
    try {
      const rows = await db
        .select()
        .from(categoryAttributes)
        .where(eq(categoryAttributes.categoryId, categoryId));

      return rows.map((row) => ({
        ...row,
        options: typeof row.options === 'string' ? JSON.parse(row.options) : row.options,
      }));
    } catch (error) {
      console.error('[CategoryAttributesRepository.getByCategoryId] Error:', error);
      return [];
    }
  }

  /**
   * Thêm một thuộc tính mới vào CSDL MySQL cho danh mục
   */
  static async addAttribute(data: CategoryAttributeData) {
    try {
      const [result] = await db.insert(categoryAttributes).values({
        categoryId: data.categoryId,
        name: data.name,
        type: data.type || 'text',
        isFilterable: data.isFilterable ?? 1,
        isRequired: data.isRequired ?? 0,
        options: data.options ? data.options : null,
      });

      return (result as any).insertId;
    } catch (error) {
      console.error('[CategoryAttributesRepository.addAttribute] Error:', error);
      throw error;
    }
  }

  /**
   * Cập nhật thuộc tính trong CSDL MySQL
   */
  static async updateAttribute(id: number, data: Partial<CategoryAttributeData>) {
    try {
      const updatePayload: any = {};
      if (data.name !== undefined) updatePayload.name = data.name;
      if (data.type !== undefined) updatePayload.type = data.type;
      if (data.isFilterable !== undefined) updatePayload.isFilterable = data.isFilterable;
      if (data.isRequired !== undefined) updatePayload.isRequired = data.isRequired;
      if (data.options !== undefined) updatePayload.options = data.options;

      await db.update(categoryAttributes).set(updatePayload).where(eq(categoryAttributes.id, id));

      return true;
    } catch (error) {
      console.error('[CategoryAttributesRepository.updateAttribute] Error:', error);
      throw error;
    }
  }

  /**
   * Xóa thuộc tính khỏi CSDL MySQL
   */
  static async deleteAttribute(id: number) {
    try {
      await db.delete(categoryAttributes).where(eq(categoryAttributes.id, id));
      return true;
    } catch (error) {
      console.error('[CategoryAttributesRepository.deleteAttribute] Error:', error);
      throw error;
    }
  }

  /**
   * Tự động phát hiện Preset thuộc tính dựa vào tên hoặc Slug của Danh mục
   */
  static detectCategoryPreset(categoryIdentifier: string = ''): CategoryPresetConfig {
    return detectCategoryPreset(categoryIdentifier);
  }

  /**
   * Khởi tạo và nạp các thuộc tính mẫu (Seed) trực tiếp vào bảng `category_attributes` trong CSDL MySQL
   */
  static async seedAttributesForCategory(
    categoryId: number,
    presetType: keyof typeof CATEGORY_PRESETS
  ) {
    const preset = CATEGORY_PRESETS[presetType];
    if (!preset) return;

    for (const attr of preset.attributes) {
      const existing = await db
        .select()
        .from(categoryAttributes)
        .where(
          and(eq(categoryAttributes.categoryId, categoryId), eq(categoryAttributes.name, attr.name))
        )
        .limit(1);

      if (existing.length === 0) {
        await db.insert(categoryAttributes).values({
          categoryId,
          name: attr.name,
          type: attr.type,
          isFilterable: 1,
          isRequired: 0,
          options: attr.options ? attr.options : null,
        });
      }
    }
  }
}
