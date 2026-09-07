import { db } from '@/lib/db/drizzle';
import { inventory } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { logger } from '@/lib/utils/logger';

export interface ReserveStockItem {
  variantId: number;
  quantity: number;
  warehouseId?: number;
}

export class InventoryService {
  /**
   * Khóa và giữ tồn kho an toàn bằng MySQL Pessimistic Locking (FOR UPDATE)
   * Đảm bảo 100% chống bán vượt tồn kho (Overselling) trong đợt Flash Sale tải cao.
   */
  static async reserveStockWithLock(items: ReserveStockItem[], tx?: any): Promise<boolean> {
    const runner = tx || db;

    return await runner.transaction(async (innerTx: any) => {
      for (const item of items) {
        // 1. Lock record trong bang inventory voi FOR UPDATE
        const [invRecord] = await (
          innerTx
            .select({
              id: inventory.id,
              quantity: inventory.quantity,
              reserved: inventory.reserved,
            })
            .from(inventory)
            .where(eq(inventory.productVariantId, item.variantId))
            .limit(1) as any
        ).for('update');

        if (!invRecord) {
          throw new Error(`Sản phẩm variant #${item.variantId} chưa khởi tạo tồn kho.`);
        }

        const available = (invRecord.quantity || 0) - (invRecord.reserved || 0);
        if (available < item.quantity) {
          throw new Error(
            `Sản phẩm không đủ tồn kho (Còn lại: ${available}, Yêu cầu: ${item.quantity}).`
          );
        }

        // 2. Cập nhật số lượng giữ kho (Reserved)
        await innerTx
          .update(inventory)
          .set({
            reserved: sql`${inventory.reserved} + ${item.quantity}`,
          })
          .where(eq(inventory.id, invRecord.id));

        logger.info(
          `[InventoryService] Locked & Reserved ${item.quantity} units for Variant #${item.variantId}`
        );
      }
      return true;
    });
  }

  /**
   * Hoàn lại tồn kho vật lý khi đơn hàng bị hủy sau thanh toán hoặc giao hàng thất bại (Boom hàng)
   */
  static async restoreStock(items: ReserveStockItem[], tx?: any): Promise<boolean> {
    const runner = tx || db;

    return await runner.transaction(async (innerTx: any) => {
      for (const item of items) {
        await innerTx
          .update(inventory)
          .set({
            quantity: sql`${inventory.quantity} + ${item.quantity}`,
          })
          .where(eq(inventory.productVariantId, item.variantId));

        logger.info(
          `[InventoryService] Restored ${item.quantity} units to physical quantity for Variant #${item.variantId}`
        );
      }
      return true;
    });
  }

  /**
   * Giải phóng lượng giữ hàng khi đơn hàng chưa thanh toán bị hủy
   */
  static async releaseReservation(items: ReserveStockItem[], tx?: any): Promise<boolean> {
    const runner = tx || db;

    return await runner.transaction(async (innerTx: any) => {
      for (const item of items) {
        await innerTx
          .update(inventory)
          .set({
            reserved: sql`GREATEST(0, ${inventory.reserved} - ${item.quantity})`,
          })
          .where(eq(inventory.productVariantId, item.variantId));

        logger.info(
          `[InventoryService] Released ${item.quantity} reserved units for Variant #${item.variantId}`
        );
      }
      return true;
    });
  }
}
