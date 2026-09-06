import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { Queue } from 'bullmq';
import redisConfiguration from '@/lib/redis/redis';

/**
 * ASYNC-03: Queue Health Monitoring endpoint.
 * Returns status of all BullMQ queues: waiting/active/completed/failed job counts.
 * Admin-only. Requires read:analytics or read:system permission.
 */
export async function GET() {
  const admin = await requirePermission(['read:analytics', 'read:system', 'all']);
  if (!admin) return ResponseWrapper.unauthorized();

  try {
    const queueNames = ['app-events', 'email-queue', 'payment-queue', 'order-timeout-queue'];
    const stats = await Promise.all(
      queueNames.map(async (name) => {
        const q = new Queue(name, { connection: redisConfiguration });
        try {
          const [waiting, active, completed, failed, delayed] = await Promise.all([
            q.getWaitingCount(),
            q.getActiveCount(),
            q.getCompletedCount(),
            q.getFailedCount(),
            q.getDelayedCount(),
          ]);
          await q.close();
          return {
            queue: name,
            waiting,
            active,
            completed,
            failed,
            delayed,
            healthy: failed === 0,
          };
        } catch (err) {
          await q.close().catch(() => {});
          return {
            queue: name,
            waiting: 0,
            active: 0,
            completed: 0,
            failed: 0,
            delayed: 0,
            error: (err as Error).message,
            healthy: false,
          };
        }
      })
    );

    const hasFailedJobs = stats.some((s) => (s.failed ?? 0) > 0 || !s.healthy);
    return ResponseWrapper.success({ queues: stats, allHealthy: !hasFailedJobs });
  } catch {
    return ResponseWrapper.serverError('Could not retrieve queue stats');
  }
}
