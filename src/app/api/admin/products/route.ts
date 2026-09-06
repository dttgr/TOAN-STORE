import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requirePermission } from '@/lib/auth/auth';
import { invalidateCachePattern } from '@/lib/redis/cache';
import { syncProductToMeilisearch } from '@/lib/search/meilisearch';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { db } from '@/lib/db/drizzle';
import { products, productImages, productColors, categories } from '@/lib/db/schema';
import { eq, and, like, or, sql, desc } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logger } from '@/lib/utils/logger';

const AdminCreateProductSchema = z.object({
  sku: z.string().max(50).optional(),
  name: z.string().min(1, 'Tên sản phẩm không được để trống').max(500),
  slug: z.string().max(500).optional(),
  price_cache: z.coerce.number().min(0, 'Giá phải lớn hơn hoặc bằng 0').default(0),
  msrp_price: z.coerce.number().min(0).optional().nullable(),
  description: z.string().max(10000).optional().default(''),
  short_description: z.string().max(1000).optional().default(''),
  brand_id: z.coerce.number().int().positive().optional().nullable(),
  category_id: z.coerce.number().int().positive().optional().nullable(),
  collection_id: z.coerce.number().int().positive().optional().nullable(),
  is_active: z.coerce.number().int().min(0).max(1).default(1),
  image_url: z.string().max(2000).optional().nullable(),
  gallery_images: z.array(z.union([z.string(), z.object({ url: z.string() })])).optional(),
  main_media_type: z.enum(['image', 'video']).optional(),
  is_new_arrival: z.boolean().optional().default(false),
  colors: z
    .array(
      z.object({
        colorName: z.string().min(1),
        colorCode: z.string().max(50).optional(),
        imageUrl: z.string().max(2000).optional(),
      })
    )
    .optional(),
});

export const dynamic = 'force-dynamic';

// GET - Lấy danh sách sản phẩm (Admin)
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:products');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem danh sách sản phẩm');

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const offset = (page - 1) * limit;

    const filters = [sql`${products.deletedAt} IS NULL`];

    if (search) {
      filters.push(or(like(products.name, `%${search}%`), like(products.sku, `%${search}%`))!);
    }
    if (status) {
      filters.push(eq(products.isActive, status === 'active' ? 1 : 0));
    }

    const data = await db
      .select({
        id: products.id,
        sku: products.sku,
        name: products.name,
        slug: products.slug,
        priceCache: products.priceCache,
        msrpPrice: products.msrpPrice,
        isActive: products.isActive,
        createdAt: products.createdAt,
        primaryImage: sql<string>`(SELECT url FROM product_images WHERE product_id = ${products.id} AND is_main = 1 LIMIT 1)`,
        categoryName: categories.name,
        totalStock: sql<number>`(
          SELECT COALESCE(SUM(i.quantity), 0)
          FROM inventory i
          JOIN product_variants pv ON i.product_variant_id = pv.id
          WHERE pv.product_id = ${products.id}
        )`,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(and(...filters))
      .orderBy(desc(products.createdAt))
      .limit(limit)
      .offset(offset);

    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(products)
      .where(and(...filters));

    const total = countResult?.count || 0;

    return ResponseWrapper.success(data, undefined, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    logger.error(error, 'Error fetching products:');
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

// POST - Tạo sản phẩm mới kèm Color Swatches
export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:products');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền tạo sản phẩm');

    const body = await request.json();
    const parsed = AdminCreateProductSchema.safeParse(body);
    if (!parsed.success) {
      return ResponseWrapper.error(
        parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', '),
        400
      );
    }

    const {
      sku,
      name,
      slug,
      price_cache,
      msrp_price,
      description,
      short_description,
      brand_id,
      category_id,
      collection_id,
      is_active,
      image_url,
      gallery_images,
      is_new_arrival,
      colors,
    } = parsed.data;

    const productId = await db.transaction(async (tx) => {
      const [result] = await tx.insert(products).values({
        sku: sku || `NK-${Date.now()}`,
        name,
        slug: slug || name.toLowerCase().replace(/\s+/g, '-'),
        priceCache: String(price_cache || 0),
        msrpPrice: msrp_price ? String(msrp_price) : null,
        description: description || '',
        shortDescription: short_description || '',
        brandId: brand_id ? Number(brand_id) : null,
        categoryId: category_id ? Number(category_id) : null,
        collectionId: collection_id ? Number(collection_id) : null,
        isActive: is_active !== undefined ? Number(is_active) : 1,
        isNewArrival: is_new_arrival ? 1 : 0,
      });

      const newId = result.insertId;

      // 1. Insert main image
      if (image_url) {
        await tx.insert(productImages).values({
          productId: newId,
          url: image_url,
          isMain: 1,
          altText: name,
        });
      }

      // 2. Insert gallery images
      if (gallery_images && gallery_images.length > 0) {
        for (const item of gallery_images) {
          const url = typeof item === 'string' ? item : item.url;
          if (url) {
            await tx.insert(productImages).values({
              productId: newId,
              url,
              isMain: 0,
              altText: name,
            });
          }
        }
      }

      // 3. Insert Product Colors
      if (colors && colors.length > 0) {
        for (let i = 0; i < colors.length; i++) {
          const c = colors[i];
          await tx.insert(productColors).values({
            productId: newId,
            colorName: c.colorName,
            colorCode: c.colorCode || '#000000',
            imageUrl: c.imageUrl || null,
            position: i,
          });
        }
      }

      // 4. Audit Logging
      await logAdminAction(
        admin.userId,
        'CREATE_PRODUCT',
        'products',
        newId,
        null,
        { sku, name, slug, price_cache, is_active: is_active ?? 1 },
        request
      );

      return newId;
    });

    await invalidateCachePattern('products:list:*');
    await invalidateCachePattern('search:query:*');
    await syncProductToMeilisearch(productId);

    return ResponseWrapper.success({ id: productId }, 'Tạo sản phẩm thành công', 201);
  } catch (error: any) {
    logger.error(error, 'Error creating product:');
    if (error.code === 'ER_DUP_ENTRY' || error.message?.includes('Duplicate entry')) {
      return ResponseWrapper.error('Tên sản phẩm hoặc mã Slug này đã tồn tại trong hệ thống', 400);
    }
    return ResponseWrapper.serverError('Internal server error', error);
  }
}
