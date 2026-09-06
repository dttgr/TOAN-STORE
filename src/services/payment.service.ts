import { db } from '@/lib/db/drizzle';
import { orders, refundRequests, notifications } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { logger } from '@/lib/utils/logger';

export class PaymentService {
  /**
   * Xử lý kịch bản khách chuyển khoản muộn cho đơn đã bị tự động hủy sau 30 phút.
   * Tự động khởi tạo Yêu cầu Hoàn tiền RefundRequest & bắn Thông báo cho khách/admin.
   */
  static async handleLatePaymentRefund(
    order: { id: number; userId?: number | null; orderNumber: string },
    amountReceived: number,
    sepayId: number,
    tx?: any
  ) {
    const runner = tx || db;
    const refundReason = `[SePay Auto-Refund] Khách chuyển khoản ${amountReceived.toLocaleString('vi-VN')}₫ cho đơn hàng #${order.orderNumber} đã bị hủy tự động. Cần Admin đối soát và hoàn tiền cho khách.`;

    const [insertedRefund] = (await runner.insert(refundRequests).values({
      orderId: order.id,
      userId: order.userId || 0,
      amount: String(amountReceived),
      reason: refundReason,
      status: 'pending',
      adminNotes: `ID Giao dịch SePay: ${sepayId}`,
    })) as any;

    const refundReqId = insertedRefund?.insertId || '';

    // Gửi thông báo cho khách nếu có tài khoản
    if (order.userId) {
      await runner.insert(notifications).values({
        userId: order.userId,
        title: `Yêu cầu hoàn tiền đơn hàng #${order.orderNumber}`,
        message: `Hệ thống đã nhận ${amountReceived.toLocaleString('vi-VN')}₫ chuyển khoản muộn cho đơn hàng #${order.orderNumber} (đã bị hủy). Đã tự động khởi tạo Yêu cầu Hoàn tiền #${refundReqId}. Ban quản trị sẽ đối soát và hoàn tiền cho bạn sớm nhất!`,
        type: 'warning',
        linkUrl: `/account/settings?tab=orders`,
      });
    }

    // Cập nhật vết ghi chú đơn hàng
    await runner
      .update(orders)
      .set({
        paymentStatus: 'paid',
        paymentConfirmedAt: sql`COALESCE(${orders.paymentConfirmedAt}, NOW())`,
        notes: sql`CONCAT(IFNULL(${orders.notes}, ""), "\n[SePay Auto-Refund] Khách chuyển muộn ${amountReceived}₫ cho đơn đã bị hủy. Đã tự động tạo Yêu cầu Hoàn tiền RefundRequest #${refundReqId}")`,
      })
      .where(eq(orders.id, order.id));

    logger.info(
      `[PaymentService] Auto-created RefundRequest #${refundReqId} for late payment on order #${order.orderNumber}`
    );
    return refundReqId;
  }

  /**
   * Xử lý kịch bản khách quét QR SePay nhưng sửa số tiền ít hơn tổng đơn (Thanh toán thiếu).
   */
  static async handlePartialPaymentWarning(
    order: { id: number; userId?: number | null; orderNumber: string },
    amountReceived: number,
    orderTotal: number,
    tx?: any
  ) {
    const runner = tx || db;
    const missingAmount = orderTotal - amountReceived;

    await runner
      .update(orders)
      .set({
        notes: sql`CONCAT(IFNULL(${orders.notes}, ""), "\n[SePay Warning] Khách chuyển THIẾU TIỀN: Đã nhận ${amountReceived}₫ / Tổng đơn: ${orderTotal}₫ (Còn thiếu: ${missingAmount}₫). Vui lòng chuyển bổ sung.")`,
      })
      .where(eq(orders.id, order.id));

    if (order.userId) {
      await runner.insert(notifications).values({
        userId: order.userId,
        title: `Thanh toán chưa đủ cho đơn hàng #${order.orderNumber}`,
        message: `Đơn hàng #${order.orderNumber} đã nhận ${amountReceived.toLocaleString('vi-VN')}₫ (Còn thiếu ${missingAmount.toLocaleString('vi-VN')}₫). Vui lòng chuyển khoản bổ sung số tiền còn thiếu để đơn hàng được xác nhận!`,
        type: 'warning',
        linkUrl: `/orders/${order.orderNumber}`,
      });
    }

    logger.warn(
      `[PaymentService] Handled partial payment warning for order #${order.orderNumber}. Missing: ${missingAmount}`
    );
  }
}
