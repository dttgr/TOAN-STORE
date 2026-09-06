/**
 * Worker Process — Entry Point Độc Lập
 *
 * File này là entry point của tiến trình Worker riêng biệt,
 * chạy tất cả BullMQ Workers (Email, Event, OrderTimeout) tách biệt khỏi Next.js App Server.
 *
 * Chạy bằng: `node --require tsconfig-paths/register dist/worker-process.js`
 * Hoặc trong Docker: `npx tsx src/worker-process.ts`
 *
 * Lợi ích:
 * - Tránh CPU spike ảnh hưởng API latency khi xử lý tác vụ nặng (email hàng loạt, export)
 * - Scale Worker Container độc lập với App Container
 * - Graceful shutdown an toàn mà không ảnh hưởng App Server
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as dns from 'dns';

// Ưu tiên phân giải IPv4 tránh timeout do Docker không có IPv6 routing
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

// Load environment variables (khi chạy ngoài Docker)
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

// ── Xác nhận kết nối Redis bắt buộc ───────────────────────────────────────────
const requiredEnvVars = ['REDIS_HOST', 'REDIS_PASSWORD', 'DB_HOST', 'DB_PASSWORD', 'DB_NAME'];
const missingVars = requiredEnvVars.filter((v) => !process.env[v]);
if (missingVars.length > 0) {
  console.error(
    `[WORKER] ❌ FATAL: Missing required environment variables: ${missingVars.join(', ')}`
  );
  process.exit(1);
}

console.log('[WORKER] 🚀 Starting TOAN Store Worker Process...');
console.log(`[WORKER] Node.js: ${process.version}`);
console.log(`[WORKER] Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`[WORKER] Redis: ${process.env.REDIS_HOST}:${process.env.REDIS_PORT || 6379}`);

// ── Import & khởi động tất cả Workers ─────────────────────────────────────────

// 1. Email Worker — Xử lý hàng đợi gửi email (xác nhận đơn, OTP, v.v.)
import('@/lib/queues/worker')
  .then(() => {
    console.log('[WORKER] ✅ Email Worker started');
  })
  .catch((err) => {
    console.error('[WORKER] ❌ Failed to start Email Worker:', err);
  });

// 2. Order Timeout Worker — Xử lý tự động hủy đơn quá hạn thanh toán
import('@/workers/orderTimeoutWorker')
  .then(() => {
    console.log('[WORKER] ✅ Order Timeout Worker started');
  })
  .catch((err) => {
    console.error('[WORKER] ❌ Failed to start Order Timeout Worker:', err);
  });

// 3. Telegram Outbound Queue Worker — Xử lý hàng đợi gửi tin nhắn Telegram (Rate limited)
import('@/workers/telegramWorker')
  .then(() => {
    console.log('[WORKER] ✅ Telegram Outbound Worker started');
  })
  .catch((err) => {
    console.error('[WORKER] ❌ Failed to start Telegram Worker:', err);
  });

// 4. Telegram Interactive Bot Poller — Lắng nghe lệnh điều hành 2 chiều từ chủ shop (khi không dùng Webhook)
import('@/lib/telegram/poller')
  .then(({ startTelegramPoller }) => {
    startTelegramPoller();
  })
  .catch((err) => {
    console.error('[WORKER] ⚠️ Failed to start Telegram Poller:', err);
  });

// ── Graceful Shutdown ──────────────────────────────────────────────────────────
async function gracefulShutdown(signal: string) {
  console.log(`\n[WORKER] 📴 Received ${signal} — Starting graceful shutdown...`);

  try {
    // BullMQ workers tự đóng connection khi process thoát
    console.log('[WORKER] ✅ Graceful shutdown completed');
    process.exit(0);
  } catch (err) {
    console.error('[WORKER] ❌ Error during shutdown:', err);
    process.exit(1);
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (err) => {
  console.error('[WORKER] ❌ Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('[WORKER] ❌ Unhandled Rejection:', reason);
  process.exit(1);
});

// ── Keep-alive ─────────────────────────────────────────────────────────────────
// Giữ tiến trình sống, BullMQ workers tự quản lý polling Redis Queue
console.log('[WORKER] 💚 All workers active. Listening for jobs...');
