import { db } from '@/lib/db/drizzle';
import { sql } from 'drizzle-orm';

export interface WebhookDeadLetterEntry {
  provider: string; // e.g. 'sepay', 'momo', 'vnpay'
  event: string;
  payload: Record<string, any>;
  errorMessage: string;
  retryCount?: number;
}

/**
 * Webhook Dead-Letter Queue (DLQ) Service
 * Lưu trữ và khôi phục các giao dịch Webhook ngân hàng/cổng thanh toán thất bại
 * để xử lý tự động lại hoặc cho phép Admin can thiệp thủ công từ trang Quản trị.
 */
export class WebhookDLQService {
  /**
   * Ghi vết Webhook giao dịch thất bại vào nhật ký hệ thống
   */
  static async recordFailedWebhook(entry: WebhookDeadLetterEntry): Promise<void> {
    console.error(
      `[WEBHOOK_DLQ_RECORD] ${entry.provider.toUpperCase()} webhook processing failed:`,
      entry.errorMessage,
      JSON.stringify(entry.payload)
    );

    try {
      // Create schema table on the fly or log via audit table if needed
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS webhook_dead_letter_queue (
          id INT AUTO_INCREMENT PRIMARY KEY,
          provider VARCHAR(50) NOT NULL,
          event VARCHAR(100) NOT NULL,
          payload JSON NOT NULL,
          error_message TEXT NOT NULL,
          retry_count INT DEFAULT 0,
          status ENUM('pending', 'retried', 'resolved', 'ignored') DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_provider_status (provider, status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await db.execute(sql`
        INSERT INTO webhook_dead_letter_queue (provider, event, payload, error_message, retry_count)
        VALUES (
          ${entry.provider},
          ${entry.event},
          ${JSON.stringify(entry.payload)},
          ${entry.errorMessage},
          ${entry.retryCount || 0}
        )
      `);
    } catch (dbErr) {
      console.error('[WEBHOOK_DLQ_FATAL] Failed to record dead letter entry to DB:', dbErr);
    }
  }
}
