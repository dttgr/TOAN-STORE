import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { invalidateCache, invalidateCachePattern } from '@/lib/redis/cache';
import { syncProductToMeilisearch, deleteProductFromMeilisearch } from '@/lib/search/meilisearch';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { db } from '@/lib/db/drizzle';
import { products, productImages, categories } from '@/lib/db/schema';
import { eq, and, like, or, sql, desc } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logger } from '@/lib/utils/logger';

export const dynamic = 'force-dynamic';

// GET - Lấy danh sách sản phẩm (Admin)
/**
 * API Lấy danh sách sản phẩm phục vụ trang Quản lý (Admin).
 * Khác với API Public, Endpoint này dùng thư viện Drizzle ORM để query
 * và bắt buộc phải qua lớp xác thực `checkAdminAuth`.
 * Hỗ trợ các filter: Tìm theo tên/SKU, lọc theo Trạng thái (Active/Inactive).
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:products');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem danh sách sản phẩm');

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100); // M2: Cap limit
    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const offset = (page - 1) * limit;

    // Building query with Drizzle
    const whereClause = eq(products.isActive, status === 'active' ? 1 : 0);
    // Note: Drizzle handles Soft Delete better but for now we follow the existing pattern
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

    // Get total count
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
  } catch (error) {
    logger.error(error, 'Error fetching products:');
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

// POST - Tạo sản phẩm mới (Admin)
/**
 * API Tạo mới sản phẩm (Admin).
 * Quy trình xử lý phức tạp:
 * 1. Insert bảng products (Dữ liệu chính).
 * 2. Insert bảng product_images (Ảnh chính).
 * 3. Invalidate Cache: Xóa các bản cache "products:list:*" để UI cập nhật ngay lập tức.
 * 4. Sync Meilisearch: Đẩy sản phẩm mới lên bộ máy tìm kiếm RAM.
 * 5. Audit Log: Ghi lại log xem admin nào đã thực hiện hành động này.
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:products');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền tạo sản phẩm');

    const body = await request.json();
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
      main_media_type,
      is_new_arrival,
    } = body;

    // Validate using ResponseWrapper
    if (!name?.trim()) return ResponseWrapper.error('Invalid product name', 400);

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

      // Insert main image
      if (image_url) {
        await tx.insert(productImages).values({
          productId: newId,
          url: image_url,
          isMain: 1,
          altText: name,
        });
      }

      // Audit Logging (within transaction to ensure record existence)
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

    // Invalidate & Sync (Outside transaction to avoid holding DB locks during external API calls)
    await invalidateCachePattern('products:list:*');
    await invalidateCachePattern('search:query:*');
    await syncProductToMeilisearch(productId);

    return ResponseWrapper.success({ id: productId }, 'Product created successfully', 201);
  } catch (error: any) {
    logger.error(error, 'Error creating product:');

    // Xử lý lỗi trùng lặp (Duplicate Entry)
    if (error.code === 'ER_DUP_ENTRY' || error.message?.includes('Duplicate entry')) {
      return ResponseWrapper.error('Tên sản phẩm hoặc mã Slug này đã tồn tại trong hệ thống', 400);
    }

    return ResponseWrapper.serverError('Internal server error', error);
  }
}

// PUT and DELETE follow similar pattern, but keep them for full conversion
export async function PUT(request: NextRequest) {
  try {
    const admin = await requirePermission('write:products');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền chỉnh sửa sản phẩm');

    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) return ResponseWrapper.error('Product ID required', 400);

    // FIX M1: Whitelist — only allow safe fields to be updated
    const allowedFields = [
      'name',
      'slug',
      'sku',
      'price_cache',
      'priceCache',
      'msrp_price',
      'msrpPrice',
      'cost_price',
      'costPrice',
      'description',
      'short_description',
      'shortDescription',
      'category_id',
      'categoryId',
      'brand_id',
      'brandId',
      'collection_id',
      'collectionId',
      'is_active',
      'isActive',
      'is_new_arrival',
      'isNewArrival',
      'gender',
    ];
    const filteredUpdates: any = {};
    Object.keys(updates).forEach((key) => {
      if (allowedFields.includes(key)) {
        // Map snake_case to camelCase for Drizzle if needed
        const mapping: any = {
          price_cache: 'priceCache',
          msrp_price: 'msrpPrice',
          cost_price: 'costPrice',
          short_description: 'shortDescription',
          category_id: 'categoryId',
          brand_id: 'brandId',
          collection_id: 'collectionId',
          is_active: 'isActive',
          is_new_arrival: 'isNewArrival',
        };
        const targetKey = mapping[key] || key;
        filteredUpdates[targetKey] = updates[key];
      }
    });

    if (Object.keys(filteredUpdates).length === 0) {
      return ResponseWrapper.error('No valid fields to update', 400);
    }

    // Transition logic: simplified for this proof of concept
    const [current] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    if (!current) return ResponseWrapper.notFound('Product not found');

    await db
      .update(products)
      .set({
        ...filteredUpdates,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      })
      .where(eq(products.id, id));

    // Audit Logging
    await logAdminAction(
      admin.userId,
      'UPDATE_PRODUCT',
      'products',
      id,
      current, // Old values
      filteredUpdates, // New values
      request
    );

    await invalidateCache(`product:detail:${id}`);
    await invalidateCachePattern('products:list:*');
    await invalidateCachePattern('search:query:*');
    await syncProductToMeilisearch(id);

    return ResponseWrapper.success(null, 'Product updated successfully');
  } catch (error) {
    logger.error(error, 'Error updating product:');
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const admin = await requirePermission('write:products');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xóa sản phẩm');

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return ResponseWrapper.error('Product ID required', 400);

    // Get product for logging
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.id, Number(id)))
      .limit(1);

    await db
      .update(products)
      .set({
        isActive: 0,
        deletedAt: sql`CURRENT_TIMESTAMP`,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      })
      .where(eq(products.id, Number(id)));

    // Audit Logging
    await logAdminAction(
      admin.userId,
      'DELETE_PRODUCT',
      'products',
      id,
      product || null,
      { status: 'deleted' },
      request
    );

    await invalidateCache(`product:detail:${id}`);
    await invalidateCachePattern('products:list:*');
    await invalidateCachePattern('search:query:*');
    await deleteProductFromMeilisearch(id);

    return ResponseWrapper.success(null, 'Product deleted successfully');
  } catch (error) {
    logger.error(error, 'Error deleting product:');
    return ResponseWrapper.serverError('Internal server error', error);
  }
}
