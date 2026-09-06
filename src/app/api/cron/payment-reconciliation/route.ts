import { NextRequest } from 'next/server';
import { ResponseWrapper } from '@/lib/api/api-response';
import { runPaymentReconciliation } from '@/lib/cron/payment-reconciliation';
import { logger } from '@/lib/utils/logger';
import { RedisLock } from '@/lib/redis/lock';

/**
 * Cron Job: Đối soát tự động trạng thái thanh toán
 *
 * Chạy mỗi 15 phút để phát hiện:
 * - Đơn hàng đã thanh toán nhưng IPN bị mất → cập nhật thành PAID
 * - Đơn hàng chưa thanh toán sau 30 phút → cập nhật thành EXPIRED
 *
 * Bảo mật: Yêu cầu CRON_SECRET header. Middleware đã chặn truy cập trái phép.
 *
 * Khuyến nghị cron schedule: `*\/15 * * * *` (mỗi 15 phút)
 */
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return ResponseWrapper.unauthorized('Unauthorized cron target access');
    }

    // Tùy chọn dry-run (chỉ kiểm tra, không cập nhật DB)
    const url = new URL(request.url);
    const dryRun = url.searchParams.get('dry_run') === 'true';
    const timeoutMinutes = parseInt(url.searchParams.get('timeout_minutes') || '30', 10);

    if (dryRun) {
      logger.info('[Reconciliation Cron] Running in DRY-RUN mode (no DB updates)');
    }

    // [ASYNC-HIGH-01 FIX] Chống chạy trùng lặp khi hệ thống scale đa instance
    const lockId = await RedisLock.acquire('cron:payment_reconciliation', 10 * 60 * 1000);
    if (!lockId) {
      return ResponseWrapper.success(
        { skipped: true, reason: 'Tác vụ đối soát đang chạy trên một máy chủ khác' },
        'Cron job is already running on another instance'
      );
    }

    try {
      const result = await runPaymentReconciliation({
        timeoutMinutes: Math.max(15, Math.min(120, timeoutMinutes)), // Giới hạn 15–120 phút
        dryRun,
      });

      return ResponseWrapper.success(
        {
          ...result,
          dryRun,
          timeoutMinutes,
          timestamp: new Date().toISOString(),
        },
        `Payment reconciliation completed. Checked: ${result.checked}, Paid: ${result.markedPaid}, Expired: ${result.markedExpired}`
      );
    } finally {
      await RedisLock.release('cron:payment_reconciliation', lockId);
    }
  } catch (error) {
    logger.error({ err: error }, '[Reconciliation Cron] Error');
    return ResponseWrapper.serverError('Payment reconciliation failed', error);
  }
}
