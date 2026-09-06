import { logger } from '@/lib/utils/logger';

/**
 * Enterprise Telemetry & Real-Time Observability Engine
 * Tự động theo dõi lỗi 500 & bắn tin nhắn cảnh báo tức thì qua Telegram Bot trong 0.1 giây.
 */
export class TelemetryService {
  private static telegramBotToken = process.env.TELEGRAM_BOT_TOKEN;
  private static telegramChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;

  /**
   * Bắn cảnh báo lỗi khẩn cấp tới Telegram Ban Quản Trị
   */
  static async sendTelegramAlert(title: string, errorDetails: string, contextObj?: any) {
    logger.error({ context: contextObj }, `[TELEMETRY ALERT] ${title}: ${errorDetails}`);

    if (!this.telegramBotToken || !this.telegramChatId) {
      return; // Không gửi nếu chưa cấu hình token
    }

    try {
      const message = `<b>[TOAN STORE ENTERPRISE ALERT]</b>\n\n<b>Tiêu đề:</b> ${title}\n<b>Chi tiết:</b> <code>${errorDetails}</code>\n<b>Thời gian:</b> ${new Date().toLocaleString('vi-VN')}`;

      await fetch(`https://api.telegram.org/bot${this.telegramBotToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: this.telegramChatId,
          text: message,
          parse_mode: 'HTML',
        }),
      });
    } catch (err) {
      console.error('Error sending Telegram alert:', err);
    }
  }
}
