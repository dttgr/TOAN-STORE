import { NextRequest } from 'next/server';
import { ResponseWrapper } from '@/lib/api/api-response';

/**
 * Worker Health Check Endpoint
 *
 * Kiểm tra trạng thái BullMQ queues để giám sát hệ thống Worker.
 * Trả về thông tin chi tiết về các queue: waiting, active, completed, failed.
 *
 * Bảo mật: Yêu cầu CRON_SECRET header (tương tự cron endpoints).
 * Endpoint này chỉ dành cho monitoring internal, không expose ra public.
 *
 * GET /api/health/workers
 * Authorization: Bearer <CRON_SECRET>
 */
export async function GET(request: NextRequest) {
  try {
    // Bảo mật: chỉ internal monitoring được gọi
    const authHeader = request.headers.get('authorization');
    const secret = process.env.CRON_SECRET;

    if (!secret || authHeader !== `Bearer ${secret}`) {
      return ResponseWrapper.unauthorized('Unauthorized');
    }

    // Lấy thông tin queue từ BullMQ
    const queueStats = await getQueueStats();

    const isHealthy = queueStats.every((q) => q.failed < 100);

    return ResponseWrapper.success(
      {
        status: isHealthy ? 'healthy' : 'degraded',
        workerMode: process.env.DISABLE_WORKERS === 'true' ? 'dedicated_container' : 'in_process',
        queues: queueStats,
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        memory: {
          heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB',
          heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + 'MB',
          rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + 'MB',
        },
      },
      isHealthy ? 'All workers healthy' : 'Some workers have high failure counts'
    );
  } catch (err) {
    console.error('[HealthCheck] Workers check error:', err);
    return ResponseWrapper.serverError('Worker health check failed', err);
  }
}

interface QueueStat {
  name: string;
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
}

async function getQueueStats(): Promise<QueueStat[]> {
  try {
    const { Queue } = await import('bullmq');
    const { default: redisConfig } = await import('@/lib/redis/redis');

    const queueNames = ['email-queue', 'event-queue', 'order-timeout-queue'];
    const stats: QueueStat[] = [];

    for (const name of queueNames) {
      try {
        const queue = new Queue(name, { connection: redisConfig });
        const [waiting, active, completed, failed, delayed] = await Promise.all([
          queue.getWaitingCount(),
          queue.getActiveCount(),
          queue.getCompletedCount(),
          queue.getFailedCount(),
          queue.getDelayedCount(),
        ]);

        stats.push({ name, waiting, active, completed, failed, delayed });
        await queue.close();
      } catch {
        stats.push({
          name,
          waiting: -1,
          active: -1,
          completed: -1,
          failed: -1,
          delayed: -1,
        });
      }
    }

    return stats;
  } catch {
    return [];
  }
}
