import { Queue, QueueOptions } from 'bullmq';
import redisConfiguration from '../redis/redis';

const defaultOptions: QueueOptions = {
  connection: redisConfiguration,
  defaultJobOptions: {
    attempts: 5, // Tăng từ 3 → 5 lần retry
    backoff: {
      type: 'exponential',
      delay: 2000, // Bắt đầu từ 2s, tăng dần: 2s → 4s → 8s → 16s → 32s
    },
    // Giữ tối đa 100 completed jobs trong 24h (cho monitoring)
    removeOnComplete: { count: 100, age: 86400 },
    // KHÔNG xóa failed jobs — Dead Letter Queue behavior
    // Failed jobs có thể review qua Bull Board hoặc /api/admin/queues/health
    removeOnFail: { count: 500 }, // Giữ tối đa 500 failed jobs
  },
};

/**
 * Interface for Email Job data
 */
export interface EmailJobData {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  templateName?: string;
  templateData?: any;
}

/**
 * Interface for Telegram Outbound Message Job data
 */
export interface TelegramJobData {
  chatId: string | number;
  text: string;
  parse_mode?: 'HTML' | 'MarkdownV2' | 'Markdown';
  reply_markup?: any;
  silent?: boolean;
}

// Initialize individual queues
export const emailQueue = new Queue<EmailJobData>('email-queue', defaultOptions);
export const paymentQueue = new Queue<any>('payment-queue', defaultOptions);
export const telegramQueue = new Queue<TelegramJobData>('telegram-queue', {
  ...defaultOptions,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: { count: 200, age: 86400 },
    removeOnFail: { count: 500 },
  },
});

console.log('Queues initialized: email-queue, payment-queue, telegram-queue');
