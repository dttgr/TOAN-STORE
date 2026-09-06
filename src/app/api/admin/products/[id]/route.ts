import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  products as productsTable,
  categories,
  brands,
  productImages,
  productColors,
  wishlistItems,
  wishlists,
  users,
} from '@/lib/db/schema';
import { eq, and, sql, desc, isNull } from 'drizzle-orm';
import { checkAdminAuth, requirePermission } from '@/lib/auth/auth';
import { sendWishlistSaleEmail } from '@/lib/mail/email-templates';
import { syncProductToMeilisearch, deleteProductFromMeilisearch } from '@/lib/search/meilisearch';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { invalidateProductCache } from '@/lib/redis/cache';
import { ResponseWrapper } from '@/lib/api/api-response';
import { z } from 'zod';
import { stripHtmlTags, sanitizeRichContent } from '@/lib/security/sanitize';

const updateProductSchema = z.object({
  name: z.string().min(1).max(500).optional(),
  sku: z.string().max(100).optional(),
  slug: z.string().max(500).optional(),
  price_cache: z.number().min(0).optional(),
  msrp_price: z.number().min(0).optional().nullable(),
  cost_price: z.number().min(0).optional().nullable(),
  description: z.string().max(50000).optional(),
  short_description: z.string().max(2000).optional(),
  category_id: z.number().int().optional(),
  brand_id: z.number().int().optional(),
  collection_id: z.number().int().optional().nullable(),
  is_active: z.boolean().optional(),
  is_new_arrival: z.boolean().optional(),
  gender: z.enum(['men', 'women', 'unisex']).optional().nullable(),
  image_url: z.string().max(2000).optional(),
  gallery_images: z.array(z.union([z.string(), z.object({ url: z.string() })])).optional(),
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

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await checkAdminAuth();
    if (!admin) {
      return ResponseWrapper.unauthorized();
    }

    const { id: idStr } = await params;
    const id = parseInt(idStr);

    if (isNaN(id)) {
      return ResponseWrapper.error('ID sản phẩm không hợp lệ', 400);
    }

    const [productData] = await db
      .select({
        product: productsTable,
        categoryName: categories.name,
        brandName: brands.name,
      })
      .from(productsTable)
      .leftJoin(categories, eq(productsTable.categoryId, categories.id))
      .leftJoin(brands, eq(productsTable.brandId, brands.id))
      .where(eq(productsTable.id, id))
      .limit(1);

    if (!productData) {
      return ResponseWrapper.notFound('Không tìm thấy sản phẩm');
    }

    // Get images
    const images = await db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(desc(productImages.isMain));

    // Get colors
    const colors = await db
      .select()
      .from(productColors)
      .where(eq(productColors.productId, id))
      .orderBy(productColors.position);

    const product = {
      ...productData.product,
      price_cache: productData.product.priceCache ? parseFloat(productData.product.priceCache) : 0,
      msrp_price: productData.product.msrpPrice ? parseFloat(productData.product.msrpPrice) : 0,
      category_name: productData.categoryName,
      brand_name: productData.brandName,
      images,
      colors,
    };

    return ResponseWrapper.success(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:products');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền chỉnh sửa sản phẩm');

    const { id: idStr } = await params;
    const id = parseInt(idStr);

    if (isNaN(id)) {
      return ResponseWrapper.error('ID sản phẩm không hợp lệ', 400);
    }

    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return ResponseWrapper.error('Dữ liệu không hợp lệ', 400);
    }

    const data = parsed.data;

    await db.transaction(async (tx) => {
      // 1. Update product table
      const updateValues: any = {};
      if (data.name !== undefined) updateValues.name = data.name;
      if (data.sku !== undefined) updateValues.sku = data.sku;
      if (data.slug !== undefined) updateValues.slug = data.slug;
      if (data.price_cache !== undefined) updateValues.priceCache = String(data.price_cache);
      if (data.msrp_price !== undefined)
        updateValues.msrpPrice = data.msrp_price ? String(data.msrp_price) : null;
      if (data.description !== undefined) updateValues.description = data.description;
      if (data.category_id !== undefined) updateValues.categoryId = data.category_id;
      if (data.brand_id !== undefined) updateValues.brandId = data.brand_id;
      if (data.is_active !== undefined) updateValues.isActive = data.is_active ? 1 : 0;
      if (data.is_new_arrival !== undefined)
        updateValues.isNewArrival = data.is_new_arrival ? 1 : 0;

      if (Object.keys(updateValues).length > 0) {
        await tx.update(productsTable).set(updateValues).where(eq(productsTable.id, id));
      }

      // 2. Update Colors if provided
      if (data.colors !== undefined) {
        await tx.delete(productColors).where(eq(productColors.productId, id));
        if (data.colors && data.colors.length > 0) {
          for (let i = 0; i < data.colors.length; i++) {
            const c = data.colors[i];
            await tx.insert(productColors).values({
              productId: id,
              colorName: c.colorName,
              colorCode: c.colorCode || '#000000',
              imageUrl: c.imageUrl || null,
              position: i,
            });
          }
        }
      }

      // 3. Audit logging
      await logAdminAction(admin.userId, 'UPDATE_PRODUCT', 'products', id, null, data, request);
    });

    await invalidateProductCache(id);
    await syncProductToMeilisearch(id);

    return ResponseWrapper.success(null, 'Cập nhật sản phẩm thành công');
  } catch (error) {
    console.error('Error updating product:', error);
    return ResponseWrapper.serverError('Lỗi server khi cập nhật sản phẩm', error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission('delete:products');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xóa sản phẩm');

    const { id: idStr } = await params;
    const id = parseInt(idStr);

    if (isNaN(id)) {
      return ResponseWrapper.error('ID sản phẩm không hợp lệ', 400);
    }

    await db
      .update(productsTable)
      .set({ deletedAt: new Date(), isActive: 0 })
      .where(eq(productsTable.id, id));
    await deleteProductFromMeilisearch(id);
    await invalidateProductCache(id);

    await logAdminAction(
      admin.userId,
      'DELETE_PRODUCT',
      'products',
      id,
      null,
      { id, deletedAt: new Date() },
      request
    );

    return ResponseWrapper.success(null, 'Xóa sản phẩm thành công');
  } catch (error) {
    console.error('Error deleting product:', error);
    return ResponseWrapper.serverError('Lỗi khi xóa sản phẩm', error);
  }
}
