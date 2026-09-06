/**
 * Cache Invalidation Helper
 *
 * Kết hợp Next.js `revalidateTag()` (ISR Cache) + Redis pattern-based deletion
 * để đảm bảo dữ liệu cũ được xóa sạch sau mỗi thao tác ghi của Admin.
 *
 * Cách dùng trong Admin API Route:
 * ```ts
 * // Sau khi update sản phẩm thành công
 * await invalidateProductCache(productId, product.slug);
 *
 * // Sau khi update đơn hàng
 * await invalidateOrderCache(orderId);
 *
 * // Sau khi update site settings / flash sale
 * await invalidateSiteCache();
 * ```
 */

import { revalidateTag, revalidatePath } from 'next/cache';
import { invalidateRAGCache } from '@/lib/ai/rag-context';

// Xóa Redis keys theo pattern bằng SCAN (không dùng KEYS để tránh block Redis)
async function deleteRedisPattern(pattern: string): Promise<void> {
  try {
    const { getRedisConnection } = await import('@/lib/redis/redis');
    const redis = getRedisConnection();

    if (!redis || redis.status !== 'ready') return;

    let cursor = '0';
    do {
      const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', `toan:${pattern}`, 'COUNT', 100);
      cursor = nextCursor;

      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } while (cursor !== '0');
  } catch (err) {
    // Log nhưng không throw — cache miss được chấp nhận, không được crash API
    console.warn('[CacheInvalidation] Redis pattern delete failed (non-critical):', err);
  }
}

/**
 * Xóa cache liên quan đến sản phẩm cụ thể.
 * Gọi sau khi admin sửa, xóa, thay đổi giá, ảnh, tồn kho.
 */
export async function invalidateProductCache(productId?: number, slug?: string): Promise<void> {
  try {
    // 1. Next.js ISR revalidation
    revalidateTag('products');
    revalidateTag('product-list');
    if (slug) {
      revalidateTag(`product-${slug}`);
      revalidatePath(`/products/${slug}`);
    }

    // 2. Redis cache cleanup
    await deleteRedisPattern('products:*');
    if (productId) {
      await deleteRedisPattern(`product:${productId}:*`);
    }
    if (slug) {
      await deleteRedisPattern(`product:slug:${slug}`);
    }

    // 3. Chat context cache (tồn kho thay đổi → RAG context cần refresh)
    invalidateRAGCache();
  } catch (err) {
    console.error('[CacheInvalidation] invalidateProductCache error:', err);
  }
}

/**
 * Xóa cache danh mục sản phẩm.
 */
export async function invalidateCategoryCache(): Promise<void> {
  try {
    revalidateTag('categories');
    revalidatePath('/categories');
    await deleteRedisPattern('categories:*');
  } catch (err) {
    console.error('[CacheInvalidation] invalidateCategoryCache error:', err);
  }
}

/**
 * Xóa cache đơn hàng người dùng.
 */
export async function invalidateOrderCache(orderId?: number, userId?: number): Promise<void> {
  try {
    revalidateTag('orders');
    if (orderId) {
      revalidateTag(`order-${orderId}`);
    }
    if (userId) {
      revalidateTag(`user-orders-${userId}`);
      await deleteRedisPattern(`orders:user:${userId}:*`);
    }
    await deleteRedisPattern(`order:${orderId || '*'}:*`);
  } catch (err) {
    console.error('[CacheInvalidation] invalidateOrderCache error:', err);
  }
}

/**
 * Xóa cache cài đặt hệ thống và các trang tĩnh.
 * Gọi sau khi admin cập nhật site_settings, banner, flash sale.
 */
export async function invalidateSiteCache(): Promise<void> {
  try {
    // ISR revalidation
    revalidateTag('site-settings');
    revalidateTag('banners');
    revalidateTag('flash-sales');
    revalidateTag('home-page');
    revalidatePath('/');
    revalidatePath('/flash-sales');

    // Redis cleanup
    await deleteRedisPattern('site_settings:*');
    await deleteRedisPattern('banners:*');
    await deleteRedisPattern('flash_sales:*');
    await deleteRedisPattern('config:*');

    // AI Chatbot RAG context cần refresh (chính sách, flash sale thay đổi)
    invalidateRAGCache();
  } catch (err) {
    console.error('[CacheInvalidation] invalidateSiteCache error:', err);
  }
}

/**
 * Xóa cache Flash Sale.
 * Gọi khi admin tạo/kết thúc/cập nhật Flash Sale.
 */
export async function invalidateFlashSaleCache(): Promise<void> {
  try {
    revalidateTag('flash-sales');
    revalidatePath('/flash-sales');
    await deleteRedisPattern('flash_sales:*');
    await deleteRedisPattern('flash_sale:*');
    // Flash sale ảnh hưởng đến RAG context của chatbot
    invalidateRAGCache();
  } catch (err) {
    console.error('[CacheInvalidation] invalidateFlashSaleCache error:', err);
  }
}

/**
 * Xóa cache Voucher / Mã giảm giá.
 */
export async function invalidateVoucherCache(): Promise<void> {
  try {
    revalidateTag('vouchers');
    await deleteRedisPattern('vouchers:*');
    await deleteRedisPattern('voucher:*');
  } catch (err) {
    console.error('[CacheInvalidation] invalidateVoucherCache error:', err);
  }
}

/**
 * Xóa toàn bộ cache ứng dụng (Emergency flush).
 * Chỉ dùng khi debug hoặc có sự cố dữ liệu nghiêm trọng.
 */
export async function invalidateAllCache(): Promise<void> {
  try {
    await deleteRedisPattern('*');
    invalidateRAGCache();
    console.warn('[CacheInvalidation] ⚠️ ALL cache flushed');
  } catch (err) {
    console.error('[CacheInvalidation] invalidateAllCache error:', err);
  }
}
