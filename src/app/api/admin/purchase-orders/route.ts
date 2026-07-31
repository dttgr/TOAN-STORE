import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  purchaseOrders,
  purchaseOrderItems,
  suppliers,
  inventory,
  productVariants,
  products,
  inventoryLogs,
} from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { eq, desc, sql, and } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

async function ensureTablesExist() {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`purchase_orders\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`po_number\` VARCHAR(100) NOT NULL UNIQUE,
        \`supplier_id\` INT NOT NULL,
        \`status\` ENUM('draft', 'sent', 'shipping', 'received', 'cancelled') NOT NULL DEFAULT 'draft',
        \`total_amount\` DECIMAL(15,2) NOT NULL DEFAULT '0.00',
        \`expected_delivery\` TIMESTAMP NULL,
        \`received_at\` TIMESTAMP NULL,
        \`notes\` TEXT,
        \`created_by_admin_id\` INT,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS \`purchase_order_items\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`purchase_order_id\` INT NOT NULL,
        \`product_variant_id\` INT NOT NULL,
        \`quantity\` INT NOT NULL,
        \`unit_cost\` DECIMAL(12,2) NOT NULL,
        \`received_quantity\` INT NOT NULL DEFAULT 0
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  } catch (err) {
    console.error('Lỗi tạo bảng purchase_orders:', err);
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    await ensureTablesExist();

    const list = await db
      .select({
        id: purchaseOrders.id,
        poNumber: purchaseOrders.poNumber,
        supplierId: purchaseOrders.supplierId,
        supplierName: suppliers.name,
        status: purchaseOrders.status,
        totalAmount: purchaseOrders.totalAmount,
        expectedDelivery: purchaseOrders.expectedDelivery,
        receivedAt: purchaseOrders.receivedAt,
        notes: purchaseOrders.notes,
        createdAt: purchaseOrders.createdAt,
      })
      .from(purchaseOrders)
      .leftJoin(suppliers, eq(purchaseOrders.supplierId, suppliers.id))
      .orderBy(desc(purchaseOrders.createdAt));

    return ResponseWrapper.success(list);
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi tải danh sách đơn nhập hàng', error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    await ensureTablesExist();
    const body = await req.json();
    const { id, supplierId, status, items, expectedDelivery, notes } = body;

    if (id) {
      // Update PO status or receive stock
      const [oldPO] = await db
        .select()
        .from(purchaseOrders)
        .where(eq(purchaseOrders.id, Number(id)))
        .limit(1);
      if (!oldPO) return ResponseWrapper.error('Không tìm thấy đơn nhập hàng', 404);

      const isBecomingReceived = oldPO.status !== 'received' && status === 'received';

      await db.transaction(async (tx) => {
        await tx
          .update(purchaseOrders)
          .set({
            status: status || oldPO.status,
            receivedAt: isBecomingReceived ? new Date() : oldPO.receivedAt,
            notes: notes !== undefined ? notes : oldPO.notes,
            updatedAt: new Date(),
          })
          .where(eq(purchaseOrders.id, Number(id)));

        // Autostar receive stock into inventory if changing to 'received'
        if (isBecomingReceived) {
          const poItems = await tx
            .select()
            .from(purchaseOrderItems)
            .where(eq(purchaseOrderItems.purchaseOrderId, Number(id)));
          for (const item of poItems) {
            // Kiểm tra tồn kho tại Warehouse 1 (mặc định)
            const [existingInv] = await tx
              .select()
              .from(inventory)
              .where(
                and(
                  eq(inventory.productVariantId, item.productVariantId),
                  eq(inventory.warehouseId, 1)
                )
              )
              .limit(1);

            let inventoryId: number;
            if (existingInv) {
              inventoryId = existingInv.id;
              await tx
                .update(inventory)
                .set({ quantity: sql`${inventory.quantity} + ${item.quantity}` })
                .where(eq(inventory.id, existingInv.id));
            } else {
              const [insertedInv] = await tx.insert(inventory).values({
                productVariantId: item.productVariantId,
                warehouseId: 1, // Kho mặc định
                quantity: item.quantity,
                reserved: 0,
              });
              inventoryId = insertedInv.insertId;
            }

            // Ghi nhận lịch sử log kho (inventory_logs)
            await tx.insert(inventoryLogs).values({
              inventoryId: inventoryId,
              adminId: auth.userId as any,
              quantityChange: item.quantity,
              reason: 'restock',
              referenceId: String(id),
              notes: `Nhập kho tự động từ Đơn nhập hàng #${oldPO.poNumber}`,
            });
          }
        }
      });

      await logAdminAction(
        auth.userId,
        'UPDATE_PURCHASE_ORDER',
        'purchase_order',
        String(id),
        { oldStatus: oldPO.status },
        { status },
        req
      ).catch(console.error);

      return ResponseWrapper.success(null, 'Cập nhật đơn nhập hàng thành công');
    } else {
      // Create new PO
      if (!supplierId || !items || !Array.isArray(items) || items.length === 0) {
        return ResponseWrapper.error('Nhà cung cấp và Sản phẩm nhập là bắt buộc', 400);
      }

      const poNumber = `PO_${Date.now().toString(36).toUpperCase()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
      let totalAmount = 0;
      items.forEach((it: any) => {
        totalAmount += Number(it.quantity || 0) * Number(it.unitCost || 0);
      });

      let newPoId: number = 0;
      await db.transaction(async (tx) => {
        const [inserted] = await tx.insert(purchaseOrders).values({
          poNumber,
          supplierId: Number(supplierId),
          status: 'draft',
          totalAmount: String(totalAmount),
          expectedDelivery: expectedDelivery ? new Date(expectedDelivery) : null,
          notes: notes || null,
          createdByAdminId: auth.userId,
        });
        newPoId = inserted.insertId;

        for (const item of items) {
          await tx.insert(purchaseOrderItems).values({
            purchaseOrderId: newPoId,
            productVariantId: Number(item.productVariantId),
            quantity: Number(item.quantity),
            unitCost: String(item.unitCost),
          });
        }
      });

      await logAdminAction(
        auth.userId,
        'CREATE_PURCHASE_ORDER',
        'purchase_order',
        String(newPoId),
        null,
        { poNumber, totalAmount },
        req
      ).catch(console.error);

      return ResponseWrapper.success({ id: newPoId, poNumber }, 'Tạo đơn nhập hàng thành công');
    }
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi lưu đơn nhập hàng', error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await checkAdminAuth();
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền truy cập');

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return ResponseWrapper.error('ID là bắt buộc', 400);

    await db.delete(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, Number(id)));
    await db.delete(purchaseOrders).where(eq(purchaseOrders.id, Number(id)));

    await logAdminAction(
      auth.userId,
      'DELETE_PURCHASE_ORDER',
      'purchase_order',
      String(id),
      null,
      { id },
      req
    ).catch(console.error);

    return ResponseWrapper.success(null, 'Đã xóa đơn nhập hàng');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi xóa đơn nhập hàng', error);
  }
}
