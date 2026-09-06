/**
 * Payment Reconciliation Library
 *
 * Tự động đối soát các đơn hàng đang ở trạng thái `pending_payment`
 * đã quá thời gian chờ (mặc định 30 phút) mà chưa nhận được IPN từ cổng thanh toán.
 *
 * Giải pháp cho tình huống:
 * - IPN webhook bị rớt mạng, không đến server
 * - Khách đã thanh toán thành công nhưng đơn hàng vẫn `pending`
 * - Đơn hàng thực sự chưa thanh toán cần tự động hủy
 *
 * Cron schedule khuyến nghị: mỗi 15 phút → /api/cron/payment-reconciliation
 */

import { db } from '@/lib/db/drizzle';
import { orders } from '@/lib/db/schema';
import { eq, and, lt, inArray, sql } from 'drizzle-orm';
import { logger } from '@/lib/utils/logger';

export interface ReconciliationResult {
  checked: number;
  markedPaid: number;
  markedExpired: number;
  errors: number;
  details: Array<{
    orderNumber: string;
    orderId: number;
    action: 'marked_paid' | 'marked_expired' | 'error' | 'still_pending';
    reason?: string;
  }>;
}

/**
 * Lấy danh sách đơn hàng pending quá hạn cần đối soát.
 * Giới hạn 50 đơn mỗi lần chạy để tránh overload.
 */
async function getPendingOrdersForReconciliation(timeoutMinutes: number = 30): Promise<
  Array<{
    id: number;
    orderNumber: string;
    paymentMethod: string | null;
    total: string;
    placedAt: Date | null;
  }>
> {
  const cutoffTime = new Date(Date.now() - timeoutMinutes * 60 * 1000);

  return db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      paymentMethod: orders.paymentMethod,
      total: orders.total,
      placedAt: orders.placedAt,
    })
    .from(orders)
    .where(
      and(
        eq(orders.status, 'pending'),
        eq(orders.paymentStatus, 'pending'),
        lt(orders.placedAt, cutoffTime),
        inArray(orders.paymentMethod, ['vnpay', 'momo', 'zalopay', 'bank_transfer'])
      )
    )
    .limit(50);
}

/**
 * Thực hiện đối soát với VNPay API.
 * Trả về trạng thái thanh toán thực tế.
 */
async function checkVNPayStatus(
  orderNumber: string,
  amount: number
): Promise<'paid' | 'not_paid' | 'error'> {
  try {
    const vnpTmnCode = process.env.VNP_TMN_CODE;
    const vnpHashSecret = process.env.VNP_HASH_SECRET;

    if (!vnpTmnCode || !vnpHashSecret) {
      return 'error';
    }

    // VNPay Query API
    const queryUrl = 'https://sandbox.vnpayment.vn/merchant_webapi/api/transaction';
    const createDate = new Date()
      .toISOString()
      .replace(/[-:T.Z]/g, '')
      .slice(0, 14);
    const txnRef = orderNumber;
    const requestId = `${Date.now()}`;

    // Build signature per VNPay spec
    const { createHmac } = await import('crypto');
    const signData = [
      requestId,
      '2.1.0',
      'querydr',
      vnpTmnCode,
      txnRef,
      createDate,
      createDate,
      '10.0.0.1',
      `Kiem tra ket qua GD OrderId:${txnRef}`,
    ].join('|');

    const secureHash = createHmac('sha512', vnpHashSecret).update(signData).digest('hex');

    const payload = {
      vnp_RequestId: requestId,
      vnp_Version: '2.1.0',
      vnp_Command: 'querydr',
      vnp_TmnCode: vnpTmnCode,
      vnp_TxnRef: txnRef,
      vnp_OrderInfo: `Kiem tra ket qua GD OrderId:${txnRef}`,
      vnp_TransactionDate: createDate,
      vnp_CreateDate: createDate,
      vnp_IpAddr: '10.0.0.1',
      vnp_SecureHash: secureHash,
    };

    const res = await fetch(queryUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return 'error';

    const data = await res.json();
    // VNPay: vnp_ResponseCode='00' AND vnp_TransactionStatus='00' = thành công
    if (data.vnp_ResponseCode === '00' && data.vnp_TransactionStatus === '00') {
      return 'paid';
    }

    return 'not_paid';
  } catch {
    return 'error';
  }
}

/**
 * Hàm chính: chạy đối soát tất cả đơn hàng pending quá hạn.
 */
export async function runPaymentReconciliation(
  options: {
    timeoutMinutes?: number;
    dryRun?: boolean;
  } = {}
): Promise<ReconciliationResult> {
  const { timeoutMinutes = 30, dryRun = false } = options;

  const result: ReconciliationResult = {
    checked: 0,
    markedPaid: 0,
    markedExpired: 0,
    errors: 0,
    details: [],
  };

  const pendingOrders = await getPendingOrdersForReconciliation(timeoutMinutes);
  result.checked = pendingOrders.length;

  if (pendingOrders.length === 0) {
    logger.info('[Reconciliation] No pending orders to reconcile.');
    return result;
  }

  logger.info(`[Reconciliation] Checking ${pendingOrders.length} pending orders...`);

  for (const order of pendingOrders) {
    try {
      const amount = Number(order.total);
      let paymentStatus: 'paid' | 'not_paid' | 'error' = 'not_paid';

      // Kiểm tra theo cổng thanh toán
      if (order.paymentMethod === 'vnpay') {
        paymentStatus = await checkVNPayStatus(order.orderNumber, amount);
      } else {
        // Các cổng khác (momo, zalopay): Nếu quá 30 phút không có IPN → hết hạn
        paymentStatus = 'not_paid';
      }

      if (paymentStatus === 'paid') {
        if (!dryRun) {
          // Cổng thanh toán xác nhận đã thanh toán nhưng IPN bị mất → cập nhật
          await db
            .update(orders)
            .set({
              status: 'confirmed',
              paymentStatus: 'paid',
              updatedAt: new Date(),
            })
            .where(eq(orders.id, order.id));
        }

        result.markedPaid++;
        result.details.push({
          orderNumber: order.orderNumber,
          orderId: order.id,
          action: 'marked_paid',
          reason: `${order.paymentMethod} confirmed payment during reconciliation`,
        });

        logger.info(
          `[Reconciliation] ✅ Order #${order.orderNumber} → marked PAID (${order.paymentMethod} confirmed)`
        );
      } else if (paymentStatus === 'not_paid') {
        // Hết hạn thanh toán → chuyển sang cancelled + failed
        if (!dryRun) {
          await db
            .update(orders)
            .set({
              status: 'cancelled',
              paymentStatus: 'failed',
              updatedAt: new Date(),
            })
            .where(eq(orders.id, order.id));
        }

        result.markedExpired++;
        result.details.push({
          orderNumber: order.orderNumber,
          orderId: order.id,
          action: 'marked_expired',
          reason: `Payment timeout after ${timeoutMinutes} minutes`,
        });

        logger.info(
          `[Reconciliation] ⏰ Order #${order.orderNumber} → marked EXPIRED (no payment after ${timeoutMinutes}m)`
        );
      } else {
        result.errors++;
        result.details.push({
          orderNumber: order.orderNumber,
          orderId: order.id,
          action: 'error',
          reason: `Could not verify payment status with ${order.paymentMethod}`,
        });
      }
    } catch (err) {
      result.errors++;
      result.details.push({
        orderNumber: order.orderNumber,
        orderId: order.id,
        action: 'error',
        reason: err instanceof Error ? err.message : 'Unknown error',
      });

      logger.error({ err }, `[Reconciliation] ❌ Error checking order #${order.orderNumber}`);
    }
  }

  logger.info(
    `[Reconciliation] Done. Checked: ${result.checked}, Paid: ${result.markedPaid}, Expired: ${result.markedExpired}, Errors: ${result.errors}`
  );

  return result;
}
