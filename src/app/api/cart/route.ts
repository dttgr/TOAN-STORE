import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getCart, addToCart, clearCart } from '@/lib/db/mysql';
import { findVariantBySize, checkStock, getProductVariants } from '@/lib/db/variants';
import { verifyAuth } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { getCache, setCache, invalidateCache } from '@/lib/redis/cache';
import { ResponseWrapper } from '@/lib/api/api-response';

/** Zod schemas for cart POST body — single add and bulk add */
const CartSingleAddSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
  size: z.string().max(50).optional().default(''),
  color: z.string().max(100).optional(),
});

const CartBulkAddSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1).max(99),
        size: z.string().max(50).optional().default(''),
        color: z.string().max(100).optional(),
      })
    )
    .min(1)
    .max(50),
});

// GET - Lấy giỏ hàng của user
/**
 * API Lấy danh sách sản phẩm trong giỏ hàng.
 * Phụ thuộc: session token (verifyAuth).
 * Dữ liệu trả về đã được map chuẩn format UI (Price được ép kiểu Float).
 */
export async function GET(request: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const userId = session.userId;
    const cacheKey = `user:cart:${userId}`;

    // Try to get from cache
    const cachedCart = await getCache<any[]>(cacheKey);
    if (cachedCart) {
      return ResponseWrapper.success(cachedCart, undefined, 200, { cached: true });
    }

    // Lấy giỏ hàng từ database
    const cartItems = await getCart(userId);

    // Map to expected format
    const formattedItems = (cartItems as any[]).map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.name,
      slug: item.slug,
      image: item.imageUrl || '/placeholder.png',
      price: parseFloat(item.price) || parseFloat(item.itemPrice) || 0,
      salePrice: item.salePrice ? parseFloat(item.salePrice) : undefined,
      sale_price: item.salePrice ? parseFloat(item.salePrice) : undefined,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      stock: item.available || 0,
      categoryId: item.categoryId,
    }));

    // Set cache (5 minutes)
    await setCache(cacheKey, formattedItems, 300);

    return ResponseWrapper.success(formattedItems);
  } catch (error) {
    console.error('Lỗi khi lấy giỏ hàng:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

// DELETE - Xóa toàn bộ giỏ hàng của user
export async function DELETE(request: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const userId = session.userId;

    // Xóa giỏ hàng từ database
    await clearCart(userId);

    // Invalidate cache
    await invalidateCache(`user:cart:${userId}`);

    return ResponseWrapper.success(null, 'Đã xóa tất cả sản phẩm khỏi giỏ hàng');
  } catch (error) {
    console.error('Lỗi khi xóa giỏ hàng:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

// Export wrapped POST handler with Rate Limit to prevent Gift Card brute-force
export const POST = withRateLimit(
  async function postHandler(request: NextRequest) {
    try {
      // Xử lý thêm vào giỏ hàng (Hỗ trợ cả đơn lẻ và hàng loạt)
      const session = await verifyAuth();
      if (!session) return ResponseWrapper.unauthorized();
      const userId = session.userId;
      const body = await request.json();

      // Trường hợp 1: Thêm hàng loạt (Bulk Add - Dùng cho Reorder)
      if (body && Array.isArray(body.items)) {
        // [ZOD-FIX] Validate bulk add payload
        const bulkParsed = CartBulkAddSchema.safeParse(body);
        if (!bulkParsed.success) {
          return ResponseWrapper.error(
            bulkParsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', '),
            400
          );
        }
        const { bulkAddToCart } = await import('@/lib/db/repositories/cart');
        const results = await bulkAddToCart(userId, bulkParsed.data.items);

        if (results.addedCount > 0) {
          await invalidateCache(`user:cart:${userId}`);
        }

        if (results.addedCount === 0 && bulkParsed.data.items.length > 0) {
          return ResponseWrapper.error(
            'Không có sản phẩm nào khả dụng để đặt lại (có thể do hết hàng hoặc size không còn tồn tại).',
            400,
            { skipped: results.skippedItems }
          );
        }

        return ResponseWrapper.success(
          { skipped: results.skippedItems },
          `Đã thêm ${results.addedCount} sản phẩm vào giỏ hàng.`
        );
      }

      // Trường hợp 2: Thêm đơn lẻ (Single Add) - [ZOD-FIX]
      const singleParsed = CartSingleAddSchema.safeParse(body);
      if (!singleParsed.success) {
        return ResponseWrapper.error(
          singleParsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join(', '),
          400
        );
      }
      const { productId, quantity, size, color } = singleParsed.data;
      const cleanSize = size ? size.trim() : '';

      let variant = cleanSize ? await findVariantBySize(productId, cleanSize) : null;
      if (!variant) {
        const variants = await getProductVariants(productId);
        if (variants && variants.length > 0) {
          variant = variants[0];
        }
      }

      if (!variant) {
        return ResponseWrapper.error('Sản phẩm chưa có biến thể hoặc Size không tồn tại', 404);
      }

      const hasAvailable = await checkStock(variant.id, quantity);
      if (!hasAvailable) {
        return ResponseWrapper.error(
          `Sản phẩm này hiện đã hết hàng và không hỗ trợ đặt trước.`,
          400,
          { available: variant.available }
        );
      }

      await addToCart(userId, productId, variant.size || cleanSize, quantity, color);

      // Invalidate cache
      await invalidateCache(`user:cart:${userId}`);

      return ResponseWrapper.success(null, 'Đã thêm vào giỏ hàng');
    } catch (error: any) {
      // Lỗi từ addToCart liên quan đến tồn kho → trả 400 với message rõ ràng
      const msg: string = error?.message || '';
      const isStockError =
        msg.includes('tồn kho') ||
        msg.includes('hết hàng') ||
        msg.includes('Giỏ hàng đã đạt') ||
        msg.includes('Chỉ còn');
      if (isStockError) {
        return ResponseWrapper.error(msg, 400);
      }
      console.error('Lỗi khi thêm vào giỏ hàng:', error);
      return ResponseWrapper.serverError('Lỗi server nội bộ', error);
    }
  },
  {
    tag: 'cart-add',
    limit: 50,
    windowMs: 60 * 1000, // 50 requests per minute for cart operations
  }
);
