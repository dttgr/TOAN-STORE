import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import * as Sentry from '@sentry/nextjs';
import { handleTelegramUpdate } from '@/lib/telegram/bot-handler';
import { getRedis } from '@/lib/redis/redis';
import { withRateLimit } from '@/lib/api/with-rate-limit';

export const dynamic = 'force-dynamic';

/**
 * So sánh an toàn Secret Token (Timing-safe comparison) chống Side-channel Attack
 */
function isValidSecretToken(incomingSecret: string | null, expectedSecret: string): boolean {
  if (!incomingSecret || !expectedSecret) return false;

  const incomingBuffer = Buffer.from(incomingSecret, 'utf8');
  const expectedBuffer = Buffer.from(expectedSecret, 'utf8');

  if (incomingBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(incomingBuffer, expectedBuffer);
}

/**
 * Webhook tiếp nhận tin nhắn từ Telegram trên môi trường Production
 * Đảm bảo an toàn bảo mật xác thực Secret Token chống giả mạo & Chống Replay Attacks (Idempotency)
 */
async function webhookHandler(req: NextRequest) {
  try {
    const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET || process.env.CRON_SECRET;

    // 1. Kiểm tra cấu hình Secret Token bắt buộc
    if (!webhookSecret) {
      console.error(
        '[Telegram Webhook] CRITICAL: TELEGRAM_WEBHOOK_SECRET is not configured on server.'
      );
      return NextResponse.json(
        { error: 'Server misconfiguration: Webhook secret not configured' },
        { status: 500 }
      );
    }

    // 2. Xác thực Secret Token từ Header do Telegram gửi sang
    const incomingSecret = req.headers.get('x-telegram-bot-api-secret-token');
    if (!isValidSecretToken(incomingSecret, webhookSecret)) {
      console.warn(
        '[Telegram Webhook] Unauthorized attempt blocked: Missing or invalid secret token.'
      );
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 3. Phân tích gói tin Update từ Telegram
    const update = await req.json();

    // 4. Cơ chế chống Replay Attack & Xử lý trùng lặp (Idempotency via Redis)
    if (update && typeof update.update_id === 'number') {
      try {
        const redis = getRedis();
        if (redis) {
          const idempotencyKey = `telegram:update:${update.update_id}`;
          // Set NX (Only if Not Exists) với thời hạn TTL 120 giây
          const acquired = await redis.set(idempotencyKey, '1', 'EX', 120, 'NX');
          if (!acquired) {
            console.warn(`[Telegram Webhook] Duplicate update_id #${update.update_id} dropped.`);
            return NextResponse.json({ ok: true, duplicate: true });
          }
        }
      } catch (redisErr) {
        console.warn('[Telegram Webhook] Redis idempotency check bypassed:', redisErr);
      }
    }

    // 5. Xử lý nghiệp vụ bot
    await handleTelegramUpdate(update);
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error('[Telegram Webhook] Unhandled exception:', err);
    try {
      Sentry.captureException(err, {
        tags: { channel: 'telegram_webhook' },
      });
    } catch {}

    return NextResponse.json(
      { ok: false, error: err?.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

// Áp dụng Rate Limiting bảo vệ Webhook (tối đa 120 requests / phút từ IP Telegram)
export const POST = withRateLimit(webhookHandler, {
  tag: 'telegram-webhook',
  limit: 120,
  windowMs: 60000,
});
