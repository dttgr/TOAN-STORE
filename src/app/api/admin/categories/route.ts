import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { db } from '@/lib/db/drizzle';
import { categories as categoriesSchema } from '@/lib/db/schema';
import { eq, sql, asc } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logger } from '@/lib/utils/logger';
import { invalidateCache } from '@/lib/redis/cache';

const CategoryCreateSchema = z.object({
  name: z.string().min(1, 'Tên danh mục không được để trống').max(255),
  slug: z.string().min(1, 'Slug không được để trống').max(255),
  description: z.string().max(1000).optional().default(''),
  image_url: z.string().max(2000).optional().nullable(),
  imageUrl: z.string().max(2000).optional().nullable(),
  position: z.coerce.number().int().min(0).default(0),
});

export const dynamic = 'force-dynamic';

const CATEGORIES_CACHE_KEY = 'global:categories';

/**
 * API Lấy tất cả danh mục (bao gồm cả danh mục ẩn).
 * Sắp xếp theo thứ tự ưu tiên hiển thị (position).
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:categories');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem danh mục');

    const data = await db
      .select({
        id: categoriesSchema.id,
        name: categoriesSchema.name,
        slug: categoriesSchema.slug,
        description: categoriesSchema.description,
        imageUrl: categoriesSchema.imageUrl,
        image_url: categoriesSchema.imageUrl,
        position: categoriesSchema.position,
        isActive: categoriesSchema.isActive,
        is_active: categoriesSchema.isActive,
        created_at: categoriesSchema.createdAt,
        updated_at: categoriesSchema.updatedAt,
        deleted_at: categoriesSchema.deletedAt,
      })
      .from(categoriesSchema)
      .where(sql`${categoriesSchema.deletedAt} IS NULL`)
      .orderBy(asc(categoriesSchema.position));

    return ResponseWrapper.success(data);
  } catch (error) {
    logger.error(error, 'Error fetching categories');
    return ResponseWrapper.serverError('Error fetching categories', error);
  }
}

/**
 * API Tạo danh mục sản phẩm mới.
 * Có ghi lại Nhật ký hoạt động (Audit Log) để truy vết.
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:categories');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền tạo danh mục');

    const body = await request.json();
    const parsed = CategoryCreateSchema.safeParse(body);
    if (!parsed.success) {
      return ResponseWrapper.badRequest(
        parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ')
      );
    }
    const { name, slug, description, image_url, imageUrl, position } = parsed.data;

    const [result] = await db.insert(categoriesSchema).values({
      name,
      slug,
      description,
      imageUrl: image_url || imageUrl || null,
      position: position || 0,
      isActive: 1,
    });

    const insertId = (result as any).insertId;

    // Invalidate public categories cache
    await invalidateCache(CATEGORIES_CACHE_KEY);

    // Log audit
    await logAdminAction(
      admin.userId,
      'CREATE_CATEGORY',
      'categories',
      String(insertId),
      null,
      { name, slug, position },
      request
    );

    return ResponseWrapper.success({ id: insertId }, 'Category created', 201);
  } catch (error) {
    logger.error(error, 'Error creating category');
    return ResponseWrapper.serverError('Error creating category', error);
  }
}
