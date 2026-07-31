import { getRedis } from '@/lib/redis/redis';
import { logger } from '@/lib/utils/logger';

/**
 * Idempotency Utility for Webhooks and Critical Financial Transactions.
 * Prevents duplicate processing of payment notifications from SePay, VNPay, MoMo.
 */
export async function processIdempotentWebhook(
  eventId: string,
  provider: string,
  handler: () => Promise<any>,
  ttlSeconds: number = 86400 // 24 hours default idempotency window
): Promise<{ duplicate: boolean; result?: any }> {
  const redis = getRedis();
  const cacheKey = `idempotency:${provider}:${eventId}`;

  try {
    if (redis) {
      // SET key only if it does not exist (NX) with expiration (EX)
      const setSuccess = await redis.set(cacheKey, 'processing', 'EX', ttlSeconds, 'NX');
      if (!setSuccess) {
        logger.info(
          `[Idempotency] Duplicate webhook detected and safely ignored for ${provider}:${eventId}`
        );
        return { duplicate: true };
      }
    }

    const result = await handler();

    if (redis) {
      await redis.set(cacheKey, 'completed', 'EX', ttlSeconds);
    }

    return { duplicate: false, result };
  } catch (error) {
    if (redis) {
      // Clean up key on failure so the webhook can be retried by payment gateway
      await redis.del(cacheKey);
    }
    throw error;
  }
}
