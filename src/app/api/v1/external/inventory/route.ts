import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { inventory, productVariants, products, warehouses } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { validateExternalApiKey } from '@/lib/auth/external-api-auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function GET(request: NextRequest) {
  // 1. Xác thực API Key đối tác với scope read:inventory
  const auth = await validateExternalApiKey(request, 'read:inventory');
  if (!auth.success) {
    return ResponseWrapper.error(auth.error || 'Unauthorized access', 401);
  }

  try {
    const list = await db
      .select({
        inventoryId: inventory.id,
        productName: products.name,
        sku: productVariants.sku,
        size: productVariants.size,
        warehouseName: warehouses.name,
        quantity: inventory.quantity,
        reserved: inventory.reserved,
      })
      .from(inventory)
      .leftJoin(productVariants, eq(inventory.productVariantId, productVariants.id))
      .leftJoin(products, eq(productVariants.productId, products.id))
      .leftJoin(warehouses, eq(inventory.warehouseId, warehouses.id))
      .limit(100);

    return ResponseWrapper.success({
      inventory: list,
      partner: auth.keyName,
    });
  } catch (error) {
    console.error('[External Inventory GET] Error:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
