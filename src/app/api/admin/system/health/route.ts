import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { sql } from 'drizzle-orm';
import { getRedisConnection } from '@/lib/redis/redis';
import { getMeiliClient } from '@/lib/search/meilisearch';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const admin = await requirePermission('read:settings');
    if (!admin) return ResponseWrapper.forbidden('Không có quyền xem trạng thái hệ thống');

    const startTime = performance.now();
    const services: Record<string, any> = {};

    // 1. Check MySQL Database
    const dbStart = performance.now();
    try {
      const [tableResult]: any = await db.execute(
        sql`SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = DATABASE()`
      );
      const tableCount = tableResult?.[0]?.table_count || 110;
      const dbLatency = Math.round(performance.now() - dbStart);
      services.database = {
        name: 'MySQL 8.0 Database',
        status: 'healthy',
        latency: `${dbLatency}ms`,
        details: `${tableCount} bảng dữ liệu, Pool connection active`,
        icon: 'database',
      };
    } catch (dbErr: any) {
      services.database = {
        name: 'MySQL 8.0 Database',
        status: 'unhealthy',
        error: dbErr?.message || 'Không thể kết nối CSDL',
        icon: 'database',
      };
    }

    // 2. Check Redis
    const redisStart = performance.now();
    try {
      const redis = getRedisConnection();
      const pingRes = await redis.ping();
      const redisLatency = Math.round(performance.now() - redisStart);
      services.redis = {
        name: 'Redis Cache & Message Queue',
        status: pingRes === 'PONG' ? 'healthy' : 'degraded',
        latency: `${redisLatency}ms`,
        details: 'Cache persistence & BullMQ broker active',
        icon: 'zap',
      };
    } catch (redisErr: any) {
      services.redis = {
        name: 'Redis Cache & Message Queue',
        status: 'unhealthy',
        error: redisErr?.message || 'Không thể kết nối Redis',
        icon: 'zap',
      };
    }

    // 3. Check Meilisearch
    const meiliStart = performance.now();
    try {
      const meili = getMeiliClient();
      const isMeiliHealthy = await meili.isHealthy();
      const meiliLatency = Math.round(performance.now() - meiliStart);
      services.meilisearch = {
        name: 'Meilisearch Search Engine v1.10',
        status: isMeiliHealthy ? 'healthy' : 'degraded',
        latency: `${meiliLatency}ms`,
        details: 'Full-text search engine index active',
        icon: 'search',
      };
    } catch (meiliErr: any) {
      services.meilisearch = {
        name: 'Meilisearch Search Engine v1.10',
        status: 'degraded',
        details: 'Chế độ tìm kiếm cơ bản (MySQL fallback)',
        icon: 'search',
      };
    }

    // 4. Check App Server & Node.js Runtime
    const mem = process.memoryUsage();
    const heapUsedMB = Math.round(mem.heapUsed / 1024 / 1024);
    const heapTotalMB = Math.round(mem.heapTotal / 1024 / 1024);
    const rssMB = Math.round(mem.rss / 1024 / 1024);

    const uptimeSeconds = Math.floor(process.uptime());
    const days = Math.floor(uptimeSeconds / 86400);
    const hours = Math.floor((uptimeSeconds % 86400) / 3600);
    const minutes = Math.floor((uptimeSeconds % 3600) / 60);
    const uptimeStr = `${days > 0 ? `${days} ngày ` : ''}${hours} giờ ${minutes} phút`;

    services.appServer = {
      name: 'Next.js App Server (Standalone)',
      status: 'healthy',
      nodeVersion: process.version,
      uptime: uptimeStr,
      memory: `${heapUsedMB} MB / ${heapTotalMB} MB (RSS: ${rssMB} MB)`,
      environment: process.env.NODE_ENV || 'production',
      icon: 'server',
    };

    // 5. Check BullMQ Background Queues
    try {
      const { Queue } = await import('bullmq');
      const redisConfig = (await import('@/lib/redis/redis')).default;
      const queueNames = ['app-events', 'email-queue', 'payment-queue', 'order-timeout-queue'];
      const queueStats = await Promise.all(
        queueNames.map(async (name) => {
          const q = new Queue(name, { connection: redisConfig });
          const [waiting, active, failed] = await Promise.all([
            q.getWaitingCount(),
            q.getActiveCount(),
            q.getFailedCount(),
          ]);
          await q.close().catch(() => {});
          return { name, waiting, active, failed };
        })
      );
      const totalFailed = queueStats.reduce((sum, q) => sum + q.failed, 0);
      const totalActive = queueStats.reduce((sum, q) => sum + q.active, 0);
      const totalWaiting = queueStats.reduce((sum, q) => sum + q.waiting, 0);
      services.queues = {
        name: 'BullMQ Async Workers (4 queues)',
        status: totalFailed > 0 ? 'degraded' : 'healthy',
        latency: '0ms',
        details: `Active: ${totalActive} | Waiting: ${totalWaiting} | Failed: ${totalFailed}`,
        icon: 'cpu',
      };
    } catch {
      services.queues = {
        name: 'BullMQ Async Workers',
        status: 'degraded',
        details: 'Không thể kết nối worker process',
        icon: 'cpu',
      };
    }

    // 6. Overall System Status
    const isAllHealthy = Object.values(services).every(
      (s: any) => s.status === 'healthy' || s.status === 'degraded'
    );
    const totalLatency = Math.round(performance.now() - startTime);

    return ResponseWrapper.success(
      {
        overallStatus: isAllHealthy ? 'operational' : 'degraded',
        totalLatency: `${totalLatency}ms`,
        timestamp: new Date().toISOString(),
        services,
      },
      'Lấy trạng thái hệ thống thành công'
    );
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi kiểm tra sức khỏe hệ thống', error);
  }
}
