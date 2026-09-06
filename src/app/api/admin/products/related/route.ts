import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { productRelated, products, productImages } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { eq, and, asc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/products/related?productId=123
 * Lấy danh sách sản phẩm liên quan của một sản phẩm
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');

    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('productId');

    if (!productId) {
      return ResponseWrapper.badRequest('Thiếu productId');
    }

    const relations = await db
      .select({
        id: productRelated.id,
        productId: productRelated.productId,
        relatedProductId: productRelated.relatedProductId,
        relationType: productRelated.relationType,
        position: productRelated.position,
        isManual: productRelated.isManual,
        createdAt: productRelated.createdAt,
        relatedProductName: products.name,
        relatedProductSku: products.sku,
        relatedProductPrice: products.priceCache,
        relatedProductImage: productImages.url,
        relatedProductActive: products.isActive,
      })
      .from(productRelated)
      .leftJoin(products, eq(productRelated.relatedProductId, products.id))
      .leftJoin(
        productImages,
        and(
          eq(productImages.productId, productRelated.relatedProductId),
          eq(productImages.isMain, 1)
        )
      )
      .where(eq(productRelated.productId, Number(productId)))
      .orderBy(asc(productRelated.position), asc(productRelated.id));

    return ResponseWrapper.success(relations);
  } catch (error) {
    console.error('[Admin Product Related GET Error]:', error);
    return ResponseWrapper.serverError('Lỗi lấy danh sách sản phẩm liên quan');
  }
}

/**
 * POST /api/admin/products/related
 * Thêm hoặc gán mới một sản phẩm liên quan
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');

    const body = await req.json();
    const { productId, relatedProductId, relationType, position, isManual } = body;

    if (!productId || !relatedProductId) {
      return ResponseWrapper.badRequest('Thiếu productId hoặc relatedProductId');
    }

    if (Number(productId) === Number(relatedProductId)) {
      return ResponseWrapper.badRequest('Sản phẩm không thể liên kết với chính nó');
    }

    const type = relationType || 'related';
    const pos = position !== undefined ? Number(position) : 0;
    const manual = isManual !== undefined ? (isManual ? 1 : 0) : 1;

    // Kiểm tra đã tồn tại liên kết cùng loại chưa
    const [existing] = await db
      .select()
      .from(productRelated)
      .where(
        and(
          eq(productRelated.productId, Number(productId)),
          eq(productRelated.relatedProductId, Number(relatedProductId)),
          eq(productRelated.relationType, type)
        )
      )
      .limit(1);

    if (existing) {
      await db
        .update(productRelated)
        .set({
          position: pos,
          isManual: manual,
        })
        .where(eq(productRelated.id, existing.id));

      return ResponseWrapper.success(existing, 'Cập nhật sản phẩm liên quan thành công');
    }

    await db.insert(productRelated).values({
      productId: Number(productId),
      relatedProductId: Number(relatedProductId),
      relationType: type,
      position: pos,
      isManual: manual,
    });

    await logAdminAction(
      auth.userId,
      'CREATE_PRODUCT_RELATION',
      'products',
      productId,
      null,
      { relatedProductId, relationType: type, position: pos },
      req
    );

    return ResponseWrapper.success(null, 'Đã liên kết sản phẩm thành công');
  } catch (error) {
    console.error('[Admin Product Related POST Error]:', error);
    return ResponseWrapper.serverError('Lỗi thêm sản phẩm liên quan');
  }
}

/**
 * DELETE /api/admin/products/related?id=123
 * Xóa một liên kết sản phẩm liên quan
 */
export async function DELETE(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.unauthorized('Bạn không có quyền truy cập');

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return ResponseWrapper.badRequest('Thiếu ID liên kết');
    }

    const [existing] = await db
      .select()
      .from(productRelated)
      .where(eq(productRelated.id, Number(id)))
      .limit(1);

    if (!existing) {
      return ResponseWrapper.notFound('Không tìm thấy liên kết cần xóa');
    }

    await db.delete(productRelated).where(eq(productRelated.id, Number(id)));

    await logAdminAction(
      auth.userId,
      'DELETE_PRODUCT_RELATION',
      'products',
      existing.productId,
      existing,
      null,
      req
    );

    return ResponseWrapper.success(null, 'Đã xóa liên kết sản phẩm');
  } catch (error) {
    console.error('[Admin Product Related DELETE Error]:', error);
    return ResponseWrapper.serverError('Lỗi xóa sản phẩm liên quan');
  }
}
