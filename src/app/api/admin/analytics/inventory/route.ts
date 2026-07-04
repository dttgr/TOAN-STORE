import { db } from '@/lib/db/drizzle';
import { inventory, productVariants, products } from '@/lib/db/schema';
import { eq, lte, sql, and } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';

/**
 * API Lấy báo cáo tồn kho: Sản phẩm sắp hết hàng.
 */
export async function GET() {
  try {
    const admin = await requirePermission('read:inventory');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem phân tích tồn kho');

    // Query các SKU sắp hết hàng (số lượng <= ngưỡng cảnh báo)
    const lowStockItems = await db
      .select({
        id: inventory.id,
        quantity: inventory.quantity,
        threshold: inventory.lowStockThreshold,
        variantSize: productVariants.size,
        sku: productVariants.sku,
        productName: products.name,
        productId: products.id,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.productVariantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(sql`${inventory.quantity} <= ${inventory.lowStockThreshold}`)
      .orderBy(inventory.quantity);

    return ResponseWrapper.success(lowStockItems);
  } catch (error) {
    console.error('Inventory Analytics Error:', error);
    return ResponseWrapper.serverError();
  }
}
