import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { orders, sepayTransactions } from '@/lib/db/schema';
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
    return credential || null;
  }

  return authHeader.trim();
}

function parseAmount(value: unknown) {
  const normalized = String(value ?? '').replace(/[,_\s]/g, '');
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

function parseDate(value: unknown) {
  const date = new Date(String(value ?? ''));
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function extractOrderNumber(...candidates: unknown[]) {
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const match = candidate.match(/NK\d+_[A-Z0-9]+/i);
    if (match) return match[0].toUpperCase();
  }
  return null;
}

/**
 * Webhook handler for SePay (Auto-confirmation of bank transfers)
 * [F1 FIX] Áp dụng rate limit 60 req/phút và Idempotency Layer chống duplicate
 */
async function sepayWebhookHandler(request: NextRequest) {
  try {
    const rawBody = await request.text();
    let body: any;

    try {
      body = JSON.parse(rawBody);
    } catch {
      logger.warn('[SePay Webhook] Invalid JSON payload');
      return sepayFailure(400);
    }

    // 1. Security: ALWAYS require webhook secret — reject if not configured
    const authHeader = request.headers.get('authorization');
    const apiKey = extractWebhookApiKey(authHeader);
    const webhookSecret = process.env.SEPAY_WEBHOOK_SECRET;

    if (!webhookSecret || apiKey !== webhookSecret) {
      logger.warn(`[SePay Webhook] Unauthorized attempt - API Key: ${apiKey?.slice(0, 8)}***`);
      return sepayFailure(401);
    }

    const {
      transferAmount,
      content,
      code,
      id: sepayId,
      gateway,
      transactionDate,
      accountNumber,
      transferType,
      accumulated,
      referenceCode,
      description,
    } = body;

    const amountReceived = parseAmount(transferAmount);
    const sepayNumericId = Number(sepayId);

    if (!Number.isSafeInteger(sepayNumericId) || !amountReceived) {
      logger.warn({ sepayId, transferAmount }, '[SePay Webhook] Invalid payload');
      return sepayFailure(400);
    }

    // Idempotency check via Redis
    const idempotency = await processIdempotentWebhook(String(sepayId), 'sepay', async () => {
      // Internal execution logic
      return true;
    });

    if (idempotency.duplicate) {
      return sepaySuccess(200);
    }

    // 2. Extract Order Number
    const orderNumber =
      typeof code === 'string' && code.trim()
        ? code.trim().toUpperCase()
        : extractOrderNumber(content, description);

    // 3. Save Transaction History (Even if order not found, for audit)
    try {
      await db
        .insert(sepayTransactions)
        .values({
          sepayId: sepayNumericId,
          gateway,
          transactionDate: parseDate(transactionDate),
          accountNumber,
          transferType,
          transferAmount: String(amountReceived),
          accumulated: String(accumulated),
          content: content ? String(content) : null,
          code: orderNumber || 'UNKNOWN',
          referenceCode,
          description,
        })
        .onDuplicateKeyUpdate({
          set: { createdAt: sql`NOW()` }, // Keep it simple for retries
        });
    } catch (dbError) {
      logger.error({ err: dbError }, '[SePay Webhook] Failed to save transaction log');
      // We continue with order processing even if logging fails
    }

    if (!orderNumber) {
      logger.info(`[SePay Webhook] Could not find order number in content: "${content}"`);
      return sepaySuccess();
    }

    if (transferType !== 'in') {
      logger.info(`[SePay Webhook] Ignoring non-incoming transaction ${sepayId} (${transferType})`);
      return sepaySuccess();
    }

    logger.info(`[SePay Webhook] Processing transaction ${sepayId} for Order ${orderNumber}`);

    // 4. Process Order Payment within a Transaction
    return await db.transaction(async (tx) => {
      // Find Order in DB with lock
      const [order] = await (
        tx
          .select({
            id: orders.id,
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

      // 5. Validate and Update
      if (order.paymentStatus === 'paid') {
        return sepaySuccess();
      }

      if (order.paymentMethod !== 'bank_transfer') {
        logger.warn(
          `[SePay Webhook] Order ${orderNumber} has payment method ${order.paymentMethod}, skipping SePay confirmation`
        );
        return sepaySuccess();
      }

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

      if (amountReceived < orderTotal) {
        logger.warn(
          `[SePay Webhook] Partial payment for ${orderNumber}: Received ${amountReceived}, Expected ${orderTotal}`
        );
        return sepaySuccess();
      }

      // 6. Update Order Status through Repository (passes tx to prevent deadlocks)
      await updateOrderStatus(orderNumber, 'payment_received', tx);

      // Additional updates specific to SePay
      await tx
        .update(orders)
        .set({
          paymentStatus: 'paid',
          paymentConfirmedAt: new Date(),
          notes: sql`CONCAT(IFNULL(${orders.notes}, ""), "\n[SePay] Giao dịch ${sepayId} - Số tiền: ${transferAmount}")`,
        })
        .where(eq(orders.id, order.id));

      logger.info(`[SePay Webhook] Successfully confirmed payment for Order ${orderNumber}`);

      return sepaySuccess();
    });
  } catch (error) {
    logger.error({ err: error }, '[SePay Webhook] Error');
    return sepayFailure(500);
  }
}

// [F1 FIX] Rate limit webhook — 60 req/phút chống DDoS/abuse
export const POST = withRateLimit(sepayWebhookHandler, {
  tag: 'webhook-sepay',
  limit: 60,
  windowMs: 60 * 1000,
});
