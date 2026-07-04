import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { aggregateDailyMetrics } from '@/lib/cron/revenue-aggregation';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { logAdminAction } from '@/lib/db/repositories/audit';

const MAX_MANUAL_METRICS_DAYS = 366;

/**
 * API Kích hoạt tổng hợp dữ liệu doanh thu (Metrics Aggregation).
 * Dùng để chạy thủ công việc gom nhóm dữ liệu đơn hàng thành báo cáo doanh thu theo ngày.
 */
async function triggerMetricsHandler(request: NextRequest) {
  try {
    const admin = await requirePermission('write:reports');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền kích hoạt tổng hợp báo cáo');

    let body: { startDate?: string; endDate?: string };
    try {
      body = (await request.json()) as { startDate?: string; endDate?: string };
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }
    const { startDate, endDate } = body;

    if (!startDate) {
      return ResponseWrapper.error('Start date is required', 400);
    }

    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : new Date(startDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return ResponseWrapper.error('Invalid date format', 400);
    }
    if (end < start) {
      return ResponseWrapper.error('End date must be after start date', 400);
    }

    const days = Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1;
    if (days > MAX_MANUAL_METRICS_DAYS) {
      return ResponseWrapper.error(
        `Manual aggregation range must not exceed ${MAX_MANUAL_METRICS_DAYS} days`,
        400
      );
    }

    const result = await aggregateDailyMetrics(start, end);

    await logAdminAction(
      admin.userId,
      'TRIGGER_METRICS_AGGREGATION',
      'reports',
      null,
      null,
      { startDate, endDate: endDate || startDate, days, result },
      request
    );

    return ResponseWrapper.success(result, 'Metrics aggregation completed successfully');
  } catch (error) {
    console.error('Error triggering aggregation:', error);
    return ResponseWrapper.serverError('Failed to trigger aggregation', error);
  }
}

export const POST = withRateLimit(triggerMetricsHandler, {
  tag: 'admin_metrics_trigger',
  limit: 5,
  windowMs: 60 * 60 * 1000,
});
