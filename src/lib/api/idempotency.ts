import { NextRequest } from 'next/server';
import { getRedisConnection } from '@/lib/redis/redis';
import { ResponseWrapper } from '@/lib/api/api-response';

/**
 * Process a request with Idempotency Protection.
 * Extracts `X-Idempotency-Key` or `idempotency-key` from headers.
 * If present, checks Redis cache for previously stored response.
 * If cached, replays the cached payload with `metadata.idempotentReplay = true`.
 * Otherwise executes handler and caches response.
 */
export async function withIdempotency(
  request: NextRequest,
  userId: number | string,
  handler: () => Promise<any>
) {
  const idempotencyKey =
    request.headers.get('x-idempotency-key') || request.headers.get('idempotency-key');

  if (!idempotencyKey) {
    return await handler();
  }

  const redis = getRedisConnection();
  const redisKey = `idempotency:${userId}:${idempotencyKey}`;

  try {
    const cached = await redis.get(redisKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      return ResponseWrapper.success(
        parsed.data,
        parsed.message,
        parsed.status || 200,
        parsed.pagination,
        { ...parsed.metadata, idempotentReplay: true }
      );
    }
  } catch (error) {
    console.error('Idempotency Redis read error:', error);
  }

  const response = await handler();

  // Cache successful responses for 24 hours (86400 seconds)
  if (response && response.status >= 200 && response.status < 300) {
    try {
      const cloned = response.clone();
      const body = await cloned.json();
      await redis.set(redisKey, JSON.stringify(body), 'EX', 86400);
    } catch (error) {
      console.error('Idempotency Redis write error:', error);
    }
  }

  return response;
}
