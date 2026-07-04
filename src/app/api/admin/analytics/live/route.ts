import { NextRequest } from 'next/server';
import { redis } from '@/lib/redis/redis';
import { requirePermission } from '@/lib/auth/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  // Validate admin with granular permission
  const admin = await requirePermission('read:reports');
  if (!admin) {
    return new Response('Forbidden', { status: 403 });
  }

  const stream = new ReadableStream({
    async start(controller) {
      // Send an initial heartbeat
      controller.enqueue('event: connected\ndata: ok\n\n');

      let isActive = true;

      req.signal.addEventListener('abort', () => {
        isActive = false;
      });

      const activeKey = `analytics:online_users`;

      while (isActive) {
        try {
          const now = Date.now();
          const thirtySecondsAgo = now - 30000;

          // 1. Remove stale users (heartbeat older than 30s)
          await redis.zremrangebyscore(activeKey, '-inf', thirtySecondsAgo);

          // 2. Count active users
          const activeCount = await redis.zcard(activeKey);

          // 3. Get top pages (optional, advanced analytics)
          // For now, we just send the count
          const data = JSON.stringify({ activeUsers: activeCount, timestamp: now });

          controller.enqueue(`data: ${data}\n\n`);
        } catch (e) {
          console.error('SSE Error:', e);
        }

        // Wait 3 seconds before next push
        if (isActive) {
          await new Promise((resolve) => setTimeout(resolve, 3000));
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
