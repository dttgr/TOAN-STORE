import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { orders, sepayTransactions, refundRequests, notifications } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { updateOrderStatus } from '@/lib/db/repositories/order';
import { logger } from '@/lib/utils/logger';
import { withRateLimit } from '@/lib/api/with-rate-limit';

import { processIdempotentWebhook } from '@/lib/security/idempotency';

export const dynamic = 'force-dynamic';

function sepaySuccess(status = 200) {
  return NextResponse.json({ success: true }, { status });
}

function sepayFailure(status = 400) {
  return NextResponse.json({ success: false }, { status });
}

function extractWebhookApiKey(authHeader: string | null) {
  if (!authHeader) return null;
  const [scheme, ...rest] = authHeader.trim().split(/\s+/);
  const credential = rest.join(' ');

  if (scheme.toLowerCase() === 'apikey' || scheme.toLowerCase() === 'bearer') {
    return credential.trim() || null;
  }

  return authHeader.trim();
}

/**
 * Webhook handler for SePay (Auto-confirmation of bank transfers)
 * [F1 FIX] Áp dụng rate limit 60 req/phút và Idempotency Layer chống duplicate
 */
async function sepayWebhookHandler(request: NextRequest) {
  try {
    const rawApiKey = process.env.SEPAY_WEBHOOK_SECRET || process.env.SEPAY_API_TOKEN;
    if (!rawApiKey) {
      logger.error(
        '[SePay Webhook] Server configuration error: SEPAY_WEBHOOK_SECRET is not configured'
      );
      return sepayFailure(500);
    }

    const incomingKey = extractWebhookApiKey(request.headers.get('authorization'));
    const isKeyValid =
      incomingKey &&
      incomingKey.length === rawApiKey.length &&
      crypto.timingSafeEqual(Buffer.from(incomingKey), Buffer.from(rawApiKey));

    if (!isKeyValid) {
      logger.warn('[SePay Webhook] Invalid or missing Authorization token');
      return sepayFailure(401);
    }

    const payload = await request.json();
    const {
      id: sepayId,
      gateway,
      transactionDate,
      accountNumber,
      code,
      content,
      transferType,
      transferAmount,
      accumulated,
      referenceCode,
      description,
    } = payload;

    const sepayNumericId = Number(sepayId);
    const amountReceived = parseFloat(transferAmount);
    if (!Number.isSafeInteger(sepayNumericId) || !amountReceived) {
      logger.warn({ sepayId, transferAmount }, '[SePay Webhook] Invalid payload');
      return sepayFailure(400);
    }

    const idempotency = await processIdempotentWebhook(String(sepayId), 'sepay', async () => {
      let orderNumber = code || referenceCode;
      if (!orderNumber && content) {
        const match =
          content.match(/NK\d+_[A-Z0-9]+/i) ||
          content.match(/TS-[\w-]+/i) ||
          content.match(/TS\d{8,14}/i) ||
          content.match(/ORD\d+/i);
        if (match) {
          orderNumber = match[0].toUpperCase();
        }
      }

      // Save transaction history to DB
      try {
        await db
          .insert(sepayTransactions)
          .values({
            sepayId: sepayNumericId,
            gateway,
            transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
            accountNumber,
            code: orderNumber || code,
            content: content ? String(content) : null,
            transferType: transferType === 'in' ? 'in' : 'out',
            transferAmount: String(transferAmount),
            accumulated: String(accumulated || 0),
            referenceCode: referenceCode ? String(referenceCode) : null,
            description: description ? String(description) : null,
          })
          .onDuplicateKeyUpdate({
            set: {
              content: content ? String(content) : null,
              transferAmount: String(transferAmount),
            },
          });
      } catch (dbErr) {
        logger.error(
          { err: dbErr },
          `[SePay Webhook] Error inserting sepayTransactions ${sepayId}`
        );
      }

      if (transferType && transferType !== 'in') {
        logger.info(
          `[SePay Webhook] Ignoring non-incoming transaction ${sepayId} (${transferType})`
        );
        return sepaySuccess();
      }

      if (!orderNumber) {
        logger.info(`[SePay Webhook] No order number matched for transaction ${sepayId}`);
        return sepaySuccess();
      }

      logger.info(`[SePay Webhook] Processing transaction ${sepayId} for Order ${orderNumber}`);

      // Process Order Payment within a Transaction
      return await db.transaction(async (tx) => {
        // Find Order in DB with lock
        const [order] = await (
          tx
            .select({
              id: orders.id,
              userId: orders.userId,
              total: orders.total,
              status: orders.status,
              paymentStatus: orders.paymentStatus,
              paymentMethod: orders.paymentMethod,
            })
            .from(orders)
            .where(eq(orders.orderNumber, orderNumber))
            .limit(1) as any
        ).for('update');

        if (!order) {
          logger.warn(
            `[SePay Webhook] Order ${orderNumber} not found but transaction ${sepayId} logged.`
          );
          return sepaySuccess();
        }

        // Validate and Update
        if (order.paymentStatus === 'paid') {
          return sepaySuccess();
        }

        if (order.paymentMethod !== 'bank_transfer') {
          logger.warn(
            `[SePay Webhook] Order ${orderNumber} has payment method ${order.paymentMethod}, skipping SePay confirmation`
          );
          return sepaySuccess();
        }

        // CASE A: LATE PAYMENT ON CANCELLED ORDER (Thanh toán muộn sau khi đơn bị hủy tự động 30 phút)
        if (order.status === 'cancelled') {
          logger.info(
            `[SePay Webhook] Order ${orderNumber} was CANCELLED before payment. Auto-creating RefundRequest.`
          );

          const refundReason = `[SePay Auto-Refund] Khách chuyển khoản ${amountReceived.toLocaleString('vi-VN')}₫ cho đơn hàng #${orderNumber} đã bị hủy tự động. Cần Admin đối soát và hoàn tiền cho khách.`;

          const [insertedRefund] = (await tx.insert(refundRequests).values({
            orderId: order.id,
            userId: order.userId || 0,
            amount: String(amountReceived),
            reason: refundReason,
            status: 'pending',
            adminNotes: `ID Giao dịch SePay: ${sepayId}`,
          })) as any;

          const refundReqId = insertedRefund?.insertId || '';

          // Notify customer if user account exists
          if (order.userId) {
            await tx.insert(notifications).values({
              userId: order.userId,
              title: `Yêu cầu hoàn tiền đơn hàng #${orderNumber}`,
              message: `Hệ thống đã nhận ${amountReceived.toLocaleString('vi-VN')}₫ chuyển khoản muộn cho đơn hàng #${orderNumber} (đã bị hủy). Đã tự động khởi tạo Yêu cầu Hoàn tiền #${refundReqId}. Ban quản trị sẽ đối soát và hoàn tiền cho bạn sớm nhất!`,
              type: 'warning',
              linkUrl: `/account/settings?tab=orders`,
            });
          }

          // Log warning on order note
          await tx
            .update(orders)
            .set({
              paymentStatus: 'paid',
              paymentConfirmedAt: sql`COALESCE(${orders.paymentConfirmedAt}, NOW())`,
              notes: sql`CONCAT(IFNULL(${orders.notes}, ""), "\n[SePay Auto-Refund] Khách chuyển muộn ${amountReceived}₫ cho đơn đã bị hủy. Đã tự động tạo Yêu cầu Hoàn tiền RefundRequest #${refundReqId}")`,
            })
            .where(eq(orders.id, order.id));

          return sepaySuccess();
        }

        // CASE B: NON-PENDING ORDERS
        if (!['pending', 'pending_payment_confirmation'].includes(order.status || '')) {
          logger.info(
            `[SePay Webhook] Order ${orderNumber} status is ${order.status}, marking payment status only`
          );
          await tx
            .update(orders)
            .set({
              paymentStatus: 'paid',
              paymentConfirmedAt: sql`COALESCE(${orders.paymentConfirmedAt}, NOW())`,
            })
            .where(eq(orders.id, order.id));
          return sepaySuccess();
        }

        const orderTotal = parseFloat(order.total);

        // CASE C: UNDERPAYMENT / PARTIAL PAYMENT (Khách quét QR nhưng sửa số tiền ít hơn tổng đơn)
        if (amountReceived < orderTotal) {
          const missingAmount = orderTotal - amountReceived;
          logger.warn(
            `[SePay Webhook] Partial payment for ${orderNumber}: Received ${amountReceived}, Expected ${orderTotal}, Missing ${missingAmount}`
          );

          // Update order notes & flag missing amount
          await tx
            .update(orders)
            .set({
              notes: sql`CONCAT(IFNULL(${orders.notes}, ""), "\n[SePay Warning] Khách chuyển THIẾU TIỀN: Đã nhận ${amountReceived}₫ / Tổng đơn: ${orderTotal}₫ (Còn thiếu: ${missingAmount}₫). Vui lòng chuyển bổ sung.")`,
            })
            .where(eq(orders.id, order.id));

          // Notify customer if user account exists
          if (order.userId) {
            await tx.insert(notifications).values({
              userId: order.userId,
              title: `Thanh toán chưa đủ cho đơn hàng #${orderNumber}`,
              message: `Đơn hàng #${orderNumber} đã nhận ${amountReceived.toLocaleString('vi-VN')}₫ (Còn thiếu ${missingAmount.toLocaleString('vi-VN')}₫). Vui lòng chuyển khoản bổ sung số tiền còn thiếu để đơn hàng được xác nhận!`,
              type: 'warning',
              linkUrl: `/orders/${orderNumber}`,
            });
          }

          // Notify Telegram warning (khách chuyển thiếu tiền)
          import('@/lib/utils/telegram')
            .then(({ sendTelegramMessage }) => {
              sendTelegramMessage(
                `
<b>⚠️ [ CẢNH BÁO: CHUYỂN KHOẢN THIẾU TIỀN ]</b>
────────────────
<b>Mã đơn hàng:</b> <code>#${orderNumber}</code>
<b>Đã nhận:</b> ${amountReceived.toLocaleString('vi-VN')}₫
<b>Tổng đơn:</b> ${orderTotal.toLocaleString('vi-VN')}₫
<b>Còn thiếu:</b> <b>${missingAmount.toLocaleString('vi-VN')}₫</b>
<b>Nội dung CK:</b> <code>${content || 'Không có'}</code>
────────────────
<i>👉 Vui lòng liên hệ khách để thu số tiền còn thiếu.</i>
              `.trim()
              ).catch(() => {});
            })
            .catch(() => {});

          return sepaySuccess();
        }

        // CASE D: FULL PAYMENT SUCCESS
        await updateOrderStatus(orderNumber, 'payment_received', tx);

        await tx
          .update(orders)
          .set({
            paymentStatus: 'paid',
            paymentConfirmedAt: new Date(),
            notes: sql`CONCAT(IFNULL(${orders.notes}, ""), "\n[SePay] Giao dịch ${sepayId} - Số tiền: ${transferAmount}")`,
          })
          .where(eq(orders.id, order.id));

        logger.info(`[SePay Webhook] Successfully confirmed payment for Order ${orderNumber}`);

        // Notify Telegram Payment Received (Non-blocking)
        import('@/lib/utils/telegram')
          .then(({ notifyPaymentReceived }) => {
            notifyPaymentReceived({
              orderNumber,
              amount: amountReceived,
              gateway: `SePay VietQR (${gateway || 'MB Bank'})`,
              transactionId: String(sepayId || referenceCode || ''),
              accountNumber: accountNumber ? String(accountNumber) : undefined,
              content: content ? String(content) : undefined,
            }).catch((tErr) =>
              logger.error({ err: tErr }, '[Telegram] Error notifying payment received')
            );
          })
          .catch(() => {});

        return sepaySuccess();
      });
    });

    if (idempotency.duplicate) {
      logger.info(`[SePay Webhook] Duplicate transaction ID ${sepayId}, skipping processing.`);
      return sepaySuccess(200);
    }

    return idempotency.result || sepaySuccess();
  } catch (error) {
    logger.error({ err: error }, '[SePay Webhook] Error');
    return sepayFailure(500);
  }
}

export const POST = withRateLimit(sepayWebhookHandler, {
  tag: 'webhook-sepay',
  limit: 60,
  windowMs: 60 * 1000,
});
