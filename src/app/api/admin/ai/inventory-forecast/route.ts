import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { orders, orderItems, inventory, productVariants, products } from '@/lib/db/schema';
import { eq, and, sql, desc } from 'drizzle-orm';
import { forecastInventory } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';

async function inventoryForecastHandler(request: NextRequest) {
  try {
    // 1. Phân quyền: Yêu cầu quyền đọc kho hàng read:inventory
    const admin = await requirePermission('read:inventory');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem dự báo tồn kho');
    }

    // 2. Thu thập dữ liệu doanh số 30 ngày qua (tối đa 100 bản ghi gần nhất)
    const salesData = await db
      .select({
        date: sql<string>`DATE_FORMAT(${orders.placedAt}, '%Y-%m-%d')`,
        productId: orderItems.productId,
        productName: orderItems.productName,
        size: orderItems.size,
        quantity: orderItems.quantity,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(
        and(
          eq(orders.status, 'delivered'),
          sql`${orders.placedAt} >= DATE_SUB(NOW(), INTERVAL 30 DAY)`
        )
      )
      .orderBy(desc(orders.placedAt))
      .limit(100);

    // 3. Thu thập dữ liệu tồn kho hiện tại (lọc các sản phẩm đang hoạt động, giới hạn 100 bản ghi để tránh cạn token)
    const stockData = await db
      .select({
        productId: products.id,
        productName: products.name,
        size: productVariants.size,
        stock: inventory.quantity,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.productVariantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(products.isActive, 1))
      .limit(100);

    if (stockData.length === 0) {
      return ResponseWrapper.success([]);
    }

    // 4. Gọi AI Gemini phân tích và dự báo
    const forecast = await forecastInventory(salesData as any, stockData as any);

    return ResponseWrapper.success(forecast);
  } catch (error: any) {
    console.error('[API_ADMIN_AI_INVENTORY_FORECAST] Error:', error);
    return ResponseWrapper.serverError(
      'Không thể kết nối với AI dự báo tồn kho. Vui lòng thử lại sau.'
    );
  }
}

// Rate limit: Tối đa 20 yêu cầu mỗi giờ
export const GET = withRateLimit(inventoryForecastHandler, {
  tag: 'admin_ai_inventory_forecast',
  limit: 20,
  windowMs: 60 * 60 * 1000,
});
