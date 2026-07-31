import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { products, inventory, productVariants, orderItems, orders } from '@/lib/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { suggestDynamicPricing } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';

async function dynamicPricingHandler(request: NextRequest) {
  try {
    // 1. Phân quyền: Cần quyền write:products tương đương quyền chỉnh sửa giá bán/sản phẩm
    const admin = await requirePermission('write:products');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền sử dụng tính năng định giá động');
    }

    const { searchParams } = new URL(request.url);
    const productIdStr = searchParams.get('productId');

    if (!productIdStr) {
      return ResponseWrapper.error('Thiếu mã sản phẩm (productId)', 400);
    }

    const productId = Number(productIdStr);
    if (isNaN(productId)) {
      return ResponseWrapper.error('Mã sản phẩm không hợp lệ', 400);
    }

    // 2. Truy vấn chi tiết sản phẩm bao gồm cả giá vốn
    const [product] = await db
      .select({
        id: products.id,
        name: products.name,
        price: products.priceCache,
        costPrice: products.costPrice,
      })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!product) {
      return ResponseWrapper.notFound('Không tìm thấy sản phẩm');
    }

    const currentPrice = parseFloat(String(product.price || 0));
    const costPrice = parseFloat(String(product.costPrice || 0));

    // 3. Tính tổng tồn kho của sản phẩm này
    const [stockResult] = await db
      .select({ totalStock: sql<number>`COALESCE(SUM(${inventory.quantity}), 0)` })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.productVariantId, productVariants.id))
      .where(eq(productVariants.productId, productId));
    const stockLevel = Number(stockResult?.totalStock || 0);

    // 4. Tính tổng doanh số bán ra của sản phẩm này trong 30 ngày qua
    const [salesResult] = await db
      .select({ totalSales: sql<number>`COALESCE(SUM(${orderItems.quantity}), 0)` })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(
        and(
          eq(orderItems.productId, productId),
          eq(orders.status, 'delivered'),
          sql`${orders.placedAt} >= DATE_SUB(NOW(), INTERVAL 30 DAY)`
        )
      );
    const salesCountLast30Days = Number(salesResult?.totalSales || 0);

    // 5. Gọi AI Gemini đề xuất giá bán động với ràng buộc giá vốn
    const dynamicPriceProposal = await suggestDynamicPricing(
      product.name,
      currentPrice,
      costPrice,
      stockLevel,
      salesCountLast30Days
    );

    // 6. Ràng buộc an toàn: Không cho phép đề xuất giá thấp hơn giá vốn + 5% biên lợi nhuận tối thiểu
    const minimumSafePrice = Math.round(costPrice * 1.05);
    if (dynamicPriceProposal.recommendedPrice < minimumSafePrice) {
      console.warn(
        `[DynamicPricing] Đề xuất giá từ AI (${dynamicPriceProposal.recommendedPrice}) quá thấp so với giá vốn (${costPrice}). Áp dụng giá sàn an toàn: ${minimumSafePrice}`
      );
      dynamicPriceProposal.recommendedPrice = minimumSafePrice;
      dynamicPriceProposal.priceChangePercent = Math.round(
        ((minimumSafePrice - currentPrice) / currentPrice) * 100
      );
      dynamicPriceProposal.reason = `${dynamicPriceProposal.reason} (Lưu ý: Giá đã được điều chỉnh về mức an toàn tối thiểu trên giá vốn để bảo toàn biên lợi nhuận).`;
    }

    return ResponseWrapper.success(dynamicPriceProposal);
  } catch (error: any) {
    const errMsg = error?.message || '';
    const geminiStatus = error?.geminiStatus;

    if (errMsg === 'API_QUOTA_EXCEEDED' || geminiStatus === 429) {
      console.warn('[API_ADMIN_AI_DYNAMIC_PRICING] Vượt hạn mức Gemini API (429).');
      return ResponseWrapper.error(
        'Gemini API đã vượt hạn mức miễn phí hôm nay. Vui lòng tạo API key mới tại https://aistudio.google.com/app/apikey rồi cập nhật vào file .env.',
        429
      );
    }

    if (errMsg === 'API_KEY_INVALID' || geminiStatus === 401) {
      console.error('[API_ADMIN_AI_DYNAMIC_PRICING] API Key Gemini không hợp lệ.');
      return ResponseWrapper.error(
        'API Key Gemini không hợp lệ hoặc đã bị thu hồi. Hãy kiểm tra lại biến GEMINI_API_KEY trong cấu hình.',
        401
      );
    }

    if (errMsg === 'INVALID_RESPONSE') {
      console.warn('[API_ADMIN_AI_DYNAMIC_PRICING] Gemini trả về response không thể parse.');
      return ResponseWrapper.error('AI trả về kết quả không hợp lệ. Vui lòng thử lại sau.', 502);
    }

    console.error('[API_ADMIN_AI_DYNAMIC_PRICING] Lỗi không xác định:', error);
    return ResponseWrapper.error(
      `Không thể kết nối với AI định giá động. Chi tiết lỗi: ${errMsg}. Vui lòng thử lại sau.`,
      503
    );
  }
}

// Rate limit: Tối đa 30 yêu cầu mỗi giờ
export const GET = withRateLimit(dynamicPricingHandler, {
  tag: 'admin_ai_dynamic_pricing',
  limit: 30,
  windowMs: 60 * 60 * 1000,
});
