/**
 * RAG Context Provider cho AI Chatbot
 *
 * Retrieval-Augmented Generation (RAG): Lấy dữ liệu thực tế từ hệ thống
 * để bổ sung vào System Prompt của Gemini AI, giúp AI trả lời chính xác về:
 * - Chính sách đổi trả, vận chuyển, bảo hành
 * - Flash sale đang chạy
 * - Tồn kho sản phẩm bán chạy
 * - Thông tin cửa hàng
 *
 * Context được cache Redis 5 phút để giảm query DB.
 */

import { db } from '@/lib/db/drizzle';
import {
  siteSettings,
  flashSales,
  flashSaleItems,
  products,
  productVariants,
  inventory,
} from '@/lib/db/schema';
import { eq, and, gte, lte, gt, desc } from 'drizzle-orm';
import { getSystemSetting } from '@/lib/config-helper';

const RAG_CACHE_TTL_SECONDS = 300; // 5 phút

// Simple in-memory cache (edge-safe, tránh import ioredis trong edge runtime)
let ragContextCache: { data: string; expiresAt: number } | null = null;

/**
 * Lấy chính sách cửa hàng từ site_settings
 */
async function getStorePolicies(): Promise<string> {
  try {
    const policyKeys = [
      'return_policy',
      'warranty_policy',
      'shipping_policy',
      'payment_policy',
      'privacy_policy',
    ];

    const rows = await db
      .select({ key: siteSettings.key, value: siteSettings.value })
      .from(siteSettings)
      .where(
        // Lọc theo các key chính sách
        eq(siteSettings.key, 'return_policy')
      )
      .limit(1);

    // Fetch all policies
    const allPolicies = await Promise.allSettled(
      policyKeys.map(async (key) => {
        const val = await getSystemSetting(key);
        return val ? `[${key.replace(/_/g, ' ').toUpperCase()}]: ${val}` : null;
      })
    );

    const policies = allPolicies
      .filter((r) => r.status === 'fulfilled' && r.value)
      .map((r) => (r as PromiseFulfilledResult<string>).value)
      .join('\n');

    return policies || 'Chính sách: Đổi trả trong 30 ngày, miễn phí vận chuyển đơn từ 500K.';
  } catch {
    return 'Chính sách: Đổi trả trong 30 ngày, miễn phí vận chuyển đơn từ 500K.';
  }
}

/**
 * Lấy Flash Sale đang active
 */
async function getActiveFlashSales(): Promise<string> {
  try {
    const now = new Date();

    const activeSales = await db
      .select({
        id: flashSales.id,
        name: flashSales.name,
        startTime: flashSales.startTime,
        endTime: flashSales.endTime,
      })
      .from(flashSales)
      .where(
        and(
          eq(flashSales.isActive, 1),
          lte(flashSales.startTime, now),
          gte(flashSales.endTime, now)
        )
      )
      .limit(3);

    if (activeSales.length === 0) {
      return 'Hiện không có Flash Sale nào đang diễn ra.';
    }

    // Lấy sản phẩm của flash sale đầu tiên
    const saleItems = await db
      .select({
        productName: products.name,
        flashPrice: flashSaleItems.flashPrice,
        discountPercentage: flashSaleItems.discountPercentage,
        quantityLimit: flashSaleItems.quantityLimit,
        quantitySold: flashSaleItems.quantitySold,
      })
      .from(flashSaleItems)
      .leftJoin(products, eq(flashSaleItems.productId, products.id))
      .where(eq(flashSaleItems.flashSaleId, activeSales[0].id))
      .limit(5);

    const saleInfo = activeSales
      .map((s) => {
        const endStr = s.endTime
          ? new Date(s.endTime).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
          : '?';
        return `Flash Sale "${s.name}" (kết thúc lúc ${endStr})`;
      })
      .join('; ');

    const itemsInfo =
      saleItems.length > 0
        ? '\nSản phẩm Flash Sale: ' +
          saleItems
            .map(
              (i) =>
                `${i.productName} - Giảm ${i.discountPercentage}%, giá ${Number(i.flashPrice).toLocaleString('vi-VN')}₫`
            )
            .join('; ')
        : '';

    return `FLASH SALE ĐANG CHẠY: ${saleInfo}${itemsInfo}`;
  } catch {
    return '';
  }
}

/**
 * Lấy thông tin tồn kho thấp (cảnh báo sắp hết hàng)
 */
async function getLowStockWarnings(): Promise<string> {
  try {
    // Các sản phẩm có ít nhất 1 variant sắp hết hàng (< 5 cái)
    const lowStockItems = await db
      .select({
        productName: products.name,
        size: productVariants.size,
        available: inventory.quantity,
      })
      .from(inventory)
      .leftJoin(productVariants, eq(inventory.productVariantId, productVariants.id))
      .leftJoin(products, eq(productVariants.productId, products.id))
      .where(
        and(
          gt(inventory.quantity, 0),
          // quantity - reserved < 5
          lte(inventory.quantity, 5)
        )
      )
      .limit(5);

    if (lowStockItems.length === 0) return '';

    return (
      '\nCẢNH BÁO SẮP HẾT HÀNG: ' +
      lowStockItems
        .map((i) => `${i.productName} (size ${i.size || 'N/A'}): còn ${i.available} cái`)
        .join('; ')
    );
  } catch {
    return '';
  }
}

/**
 * Hàm chính: build RAG context string để inject vào System Prompt.
 * Cache trong 5 phút để không query DB liên tục.
 */
export async function buildRAGContext(): Promise<string> {
  // Kiểm tra cache
  if (ragContextCache && Date.now() < ragContextCache.expiresAt) {
    return ragContextCache.data;
  }

  try {
    const [policies, flashSaleInfo, lowStockInfo] = await Promise.allSettled([
      getStorePolicies(),
      getActiveFlashSales(),
      getLowStockWarnings(),
    ]);

    const policyText = policies.status === 'fulfilled' ? policies.value : '';
    const flashText = flashSaleInfo.status === 'fulfilled' ? flashSaleInfo.value : '';
    const stockText = lowStockInfo.status === 'fulfilled' ? lowStockInfo.value : '';

    const context = [
      '=== THÔNG TIN THỰC TẾ HỆ THỐNG (Cập nhật tự động) ===',
      policyText,
      flashText,
      stockText,
      '=== KẾT THÚC THÔNG TIN HỆ THỐNG ===',
    ]
      .filter(Boolean)
      .join('\n\n');

    // Lưu cache
    ragContextCache = {
      data: context,
      expiresAt: Date.now() + RAG_CACHE_TTL_SECONDS * 1000,
    };

    return context;
  } catch (err) {
    console.error('[RAG] Error building context:', err);
    return '';
  }
}

/**
 * Xóa cache RAG (gọi khi admin cập nhật chính sách hoặc bắt đầu Flash Sale)
 */
export function invalidateRAGCache(): void {
  ragContextCache = null;
}
