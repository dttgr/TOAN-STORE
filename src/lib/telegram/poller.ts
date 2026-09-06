/**
 * Telegram Long Polling Engine cho Localhost & Background Worker
 * Giúp Bot phản hồi tin nhắn tức thì mà không cần Public Domain hay HTTPS.
 */
import * as dotenv from 'dotenv';
import * as path from 'path';
import { handleTelegramUpdate } from './bot-handler';
import { callTelegramApi } from './telegram-client';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

let offset = 0;
let isRunning = true;

export async function startTelegramPoller() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.warn('[Telegram Poller] ⚠️ TELEGRAM_BOT_TOKEN not set. Poller skipped.');
    return;
  }

  if (process.env.TELEGRAM_WEBHOOK_URL) {
    console.log(
      '[Telegram Poller] ℹ️ TELEGRAM_WEBHOOK_URL is set. Webhook mode is active; skipping long poller.'
    );
    return;
  }

  console.log('[Telegram Poller] 🚀 Starting High-Performance Telegram Long Polling Engine...');
  console.log(`[Telegram Poller] Authorized Chat ID: ${process.env.TELEGRAM_CHAT_ID}`);

  // Clear any existing webhook to avoid 409 Conflict
  try {
    const delData = await callTelegramApi('deleteWebhook', { drop_pending_updates: false }, 10000);
    if (delData.ok) {
      console.log('[Telegram Poller] 🧹 Cleared active Telegram webhook successfully.');
    }
  } catch (err: any) {
    console.warn('[Telegram Poller] ⚠️ Could not clear webhook:', err.message);
  }

  let retryDelay = 2000;

  while (isRunning) {
    try {
      const data = await callTelegramApi<any[]>(
        'getUpdates',
        {
          offset,
          timeout: 25,
          allowed_updates: ['message', 'callback_query'],
        },
        35000
      );

      if (!data.ok) {
        console.warn(
          `[Telegram Poller] ⚠️ getUpdates failed: ${data.description}. Retrying in ${retryDelay}ms...`
        );
        await new Promise((r) => setTimeout(r, retryDelay));
        retryDelay = Math.min(retryDelay * 2, 30000);
        continue;
      }

      retryDelay = 2000; // Reset backoff on success

      if (Array.isArray(data.result) && data.result.length > 0) {
        for (const update of data.result) {
          offset = update.update_id + 1;
          // Dispatch immediately without blocking the polling loop
          void handleTelegramUpdate(update).catch((err) =>
            console.error('[Telegram Poller] Error handling update:', err)
          );
        }
      }
    } catch (err: any) {
      console.error('[Telegram Poller] Polling exception:', err.message);
      await new Promise((r) => setTimeout(r, retryDelay));
      retryDelay = Math.min(retryDelay * 2, 30000);
    }
  }
}

export function stopTelegramPoller() {
  isRunning = false;
}

// Chạy trực tiếp qua lệnh `npx tsx src/lib/telegram/poller.ts`
if (require.main === module) {
  startTelegramPoller();
}
