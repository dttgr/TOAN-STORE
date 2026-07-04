import { NextRequest, NextResponse } from 'next/server';
import { redis } from '@/lib/redis/redis';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * POST - Ghi nhận heartbeat của người dùng để track online analytics.
 * Bảo mật: Rate limit 30 req/phút để chống spam inflate analytics data.
 */
async function heartbeatHandler(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || '127.0.0.1';
    let sessionId = req.cookies.get('session')?.value;
    if (!sessionId) {
      sessionId = `anon-${ip}`;
    }

    const body = await req.json();
    const { pathname, device } = body;

    // Validate pathname để tránh inject key rác vào Redis
    const safePath =
      typeof pathname === 'string' && pathname.startsWith('/') ? pathname.slice(0, 200) : '/';

    const now = Date.now();
    const activeKey = `analytics:online_users`;

    // 1. Thêm user vào active set với timestamp hiện tại
    await redis.zadd(activeKey, now, sessionId);

    // 2. Track trang hiện tại
    await redis.setex(`analytics:user:${sessionId}:page`, 30, safePath);
    if (device && typeof device === 'string') {
      await redis.setex(`analytics:user:${sessionId}:device`, 30, device.slice(0, 50));
    }

    // 3. Track daily unique visits and total page views
    const today = new Date().toISOString().split('T')[0];

    // Unique visits
    await redis.sadd(`analytics:daily_visits:${today}`, sessionId);
    await redis.expire(`analytics:daily_visits:${today}`, 2 * 24 * 60 * 60); // 2 days TTL

    // Page views (only if page changed or is a new session)
    const lastPageKey = `analytics:user:${sessionId}:last_page`;
    const lastPage = await redis.get(lastPageKey);
    if (lastPage !== safePath) {
      await redis.incr(`analytics:daily_pageviews:${today}`);
      await redis.expire(`analytics:daily_pageviews:${today}`, 2 * 24 * 60 * 60); // 2 days TTL
      await redis.setex(lastPageKey, 30, safePath);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to record heartbeat' }, { status: 500 });
  }
}

export const POST = withRateLimit(heartbeatHandler, {
  tag: 'analytics-heartbeat',
  limit: 30,
  windowMs: 60 * 1000,
});
