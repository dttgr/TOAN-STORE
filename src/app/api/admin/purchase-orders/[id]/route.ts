import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  purchaseOrders,
  purchaseOrderItems,
  suppliers,
  productVariants,
  products,
} from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth, requirePermission } from '@/lib/auth/auth';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requirePermission(['read:inventory', 'manage:inventory']);
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập đơn nhập hàng');

    const { id: idStr } = await params;
    const id = parseInt(idStr);
    if (isNaN(id)) return ResponseWrapper.error('ID đơn nhập hàng không hợp lệ', 400);

    const [po] = await db
      .select({
        id: purchaseOrders.id,
        poNumber: purchaseOrders.poNumber,
        supplierId: purchaseOrders.supplierId,
        supplierName: suppliers.name,
        supplierCode: suppliers.code,
        supplierPhone: suppliers.phone,
        supplierEmail: suppliers.email,
        supplierAddress: suppliers.address,
        status: purchaseOrders.status,
        totalAmount: purchaseOrders.totalAmount,
        expectedDelivery: purchaseOrders.expectedDelivery,
        receivedAt: purchaseOrders.receivedAt,
        notes: purchaseOrders.notes,
        createdAt: purchaseOrders.createdAt,
        updatedAt: purchaseOrders.updatedAt,
      })
      .from(purchaseOrders)
      .leftJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
      .where(eq(purchaseOrders.id, id))
      .limit(1);

    if (!po) return ResponseWrapper.notFound('Không tìm thấy đơn nhập hàng');

    const items = await db
      .select({
        id: purchaseOrderItems.id,
        productVariantId: purchaseOrderItems.productVariantId,
        quantity: purchaseOrderItems.quantity,
        unitCost: purchaseOrderItems.unitCost,
        receivedQuantity: purchaseOrderItems.receivedQuantity,
        productName: products.name,
        sku: productVariants.sku,
        size: productVariants.size,
      })
      .from(purchaseOrderItems)
      .leftJoin(productVariants, eq(purchaseOrderItems.productVariantId, productVariants.id))
      .leftJoin(products, eq(productVariants.productId, products.id))
      .where(eq(purchaseOrderItems.purchaseOrderId, id));

    return ResponseWrapper.success({
      ...po,
      items: items.map((it) => ({
        ...it,
        totalPrice: Number(it.quantity) * Number(it.unitCost),
      })),
    });
  } catch (error: any) {
    console.error('Error fetching PO detail:', error);
    return ResponseWrapper.serverError('Lỗi tải chi tiết đơn nhập hàng', error);
  }
}
