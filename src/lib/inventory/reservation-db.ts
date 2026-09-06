import { db } from '@/lib/db/drizzle';
import { stockReservations, stockReservationItems } from '@/lib/db/schema';
import { eq, and, sql, lt } from 'drizzle-orm';

export interface StockReservationItemInput {
  productVariantId: number;
  quantity: number;
}

/**
 * Persistent Stock Reservation Manager (MySQL Audit Trail)
 * Lưu trữ các phiên giữ hàng tạm thời vào bảng stockReservations và stockReservationItems
 * để hỗ trợ phân tích kho bãi và đối soát giao dịch đặt hàng.
 */
export class PersistentStockReservationManager {
  /**
   * Tạo phiên giữ hàng mới trong CSDL MySQL
   */
  static async createReservation(
    sessionId: string,
    items: StockReservationItemInput[],
    ttlMinutes: number = 30
  ): Promise<number> {
    try {
      const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

      const reservationId = await db.transaction(async (tx) => {
        // 1. Tạo bản ghi phiên giữ chỗ
        const [res] = await tx.insert(stockReservations).values({
          sessionId,
          expiresAt,
        });

        const rId = Number((res as any).insertId);

        // 2. Tạo chi tiết từng sản phẩm giữ chỗ
        if (items && items.length > 0) {
          const itemValues = items.map((item) => ({
            reservationId: rId,
            productVariantId: item.productVariantId,
            quantity: item.quantity,
          }));

          await tx.insert(stockReservationItems).values(itemValues);
        }

        return rId;
      });

      return reservationId;
    } catch (error) {
      console.error('[PersistentStockReservationManager.createReservation] Error:', error);
      throw error;
    }
  }

  /**
   * Giải phóng phiên giữ hàng theo sessionId khi đặt hàng hoàn tất hoặc khách hủy giỏ
   */
  static async releaseReservation(sessionId: string): Promise<boolean> {
    try {
      const [res] = await db
        .select({ id: stockReservations.id })
        .from(stockReservations)
        .where(eq(stockReservations.sessionId, sessionId))
        .limit(1);

      if (res) {
        await db.delete(stockReservations).where(eq(stockReservations.id, res.id));
        return true;
      }
      return false;
    } catch (error) {
      console.error(
        `[PersistentStockReservationManager.releaseReservation] Error for ${sessionId}:`,
        error
      );
      return false;
    }
  }

  /**
   * Tự động dọn dẹp các phiên giữ hàng đã hết hạn (> 30 phút)
   */
  static async cleanupExpiredReservations(): Promise<number> {
    try {
      const now = new Date();
      const expired = await db
        .select({ id: stockReservations.id })
        .from(stockReservations)
        .where(lt(stockReservations.expiresAt, now));

      if (expired.length > 0) {
        for (const record of expired) {
          await db.delete(stockReservations).where(eq(stockReservations.id, record.id));
        }
      }

      return expired.length;
    } catch (error) {
      console.error('[PersistentStockReservationManager.cleanupExpiredReservations] Error:', error);
      return 0;
    }
  }
}
