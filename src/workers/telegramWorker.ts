import { Worker, Job } from 'bullmq';
import redisConfiguration from '@/lib/redis/redis';
import { TelegramJobData } from '@/lib/queues/queue';
import { callTelegramApi } from '@/lib/telegram/telegram-client';

/**
 * Worker xử lý hàng đợi gửi tin nhắn Telegram Outbound
 * Đảm bảo:
 * - Rate limit: Max 25 tin / giây (an toàn dưới ngưỡng 30 req/s của Telegram Bot API)
 * - Tự động retry với exponential backoff khi gặp lỗi mạng
 * - Xử lý fallback về plain text nếu payload HTML bị lỗi parse
 */
export const telegramWorker = new Worker<TelegramJobData>(
  'telegram-queue',
  async (job: Job<TelegramJobData>) => {
    const { chatId, text, parse_mode, reply_markup, silent } = job.data;
    console.log(`[Telegram Worker] 📤 Sending job ${job.id} to chat ${chatId}`);

    const payload: Record<string, any> = {
      chat_id: chatId,
      text,
      parse_mode: parse_mode || 'HTML',
      disable_notification: !!silent,
    };

    if (reply_markup) {
      payload.reply_markup = reply_markup;
    }

    const res = await callTelegramApi('sendMessage', payload, 15000);

    if (!res.ok) {
      // Fallback sang plain text nếu HTML lỗi cú pháp
      if (res.description && res.description.toLowerCase().includes('parse')) {
        console.warn(
          `[Telegram Worker] ⚠️ HTML parse error for job ${job.id}, falling back to plain text`
        );
        const plainPayload = {
          ...payload,
          text: text.replace(/<[^>]*>/g, ''),
          parse_mode: undefined,
        };
        const retryRes = await callTelegramApi('sendMessage', plainPayload, 15000);
        if (!retryRes.ok) {
          throw new Error(`Telegram Plaintext Error: ${retryRes.description || 'Unknown error'}`);
        }
        return { success: true, fallback: true };
      }

      throw new Error(`Telegram API Error: ${res.description || 'Unknown error'}`);
    }

    return { success: true };
  },
  {
    connection: redisConfiguration,
    concurrency: 5,
    limiter: {
      max: 25, // 25 messages per second
      duration: 1000,
    },
  }
);

telegramWorker.on('completed', (job) => {
  console.log(`[Telegram Worker] ✅ Job ${job.id} completed successfully`);
});

telegramWorker.on('failed', (job, err) => {
  console.error(`[Telegram Worker] ❌ Job ${job?.id} failed: ${err.message}`);
});

console.log('[Telegram Worker] 🚀 Telegram Outbound Worker started (limiter: 25 msg/s)...');
