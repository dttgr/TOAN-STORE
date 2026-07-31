import { NextRequest } from 'next/server';
import { RateLimiter } from './rate-limit';
import { ResponseWrapper } from './api-response';
import { getClientIp } from '../security/ip-utils';

export type RateLimitDomainTier = 'auth' | 'ai' | 'checkout' | 'public' | 'admin';

const DOMAIN_LIMITS: Record<RateLimitDomainTier, { limit: number; windowMs: number }> = {
  auth: { limit: 5, windowMs: 60 * 1000 }, // 5 requests / minute
  ai: { limit: 10, windowMs: 60 * 1000 }, // 10 requests / minute
  checkout: { limit: 20, windowMs: 60 * 1000 }, // 20 requests / minute
  admin: { limit: 60, windowMs: 60 * 1000 }, // 60 requests / minute
  public: { limit: 100, windowMs: 60 * 1000 }, // 100 requests / minute
};

/**
 * Enforces rate limiting on a NextRequest based on domain safety tier.
 */
export async function enforceDomainRateLimit(
  req: NextRequest,
  tier: RateLimitDomainTier,
  customTag?: string
) {
  const ip = await getClientIp(req);
  const tag = customTag || `domain_${tier}`;
  const limiter = RateLimiter.getInstance(tag);
  const { limit, windowMs } = DOMAIN_LIMITS[tier];

  const result = await limiter.check(ip, limit, windowMs);

  if (!result.success) {
    return ResponseWrapper.error(
      `Tần suất truy cập vượt quá giới hạn cho phép cho phân hệ ${tier.toUpperCase()}. Vui lòng thử lại sau giây lát.`,
      429,
      {
        tier,
        limit: result.limit,
        resetTime: new Date(result.reset).toISOString(),
      }
    );
  }

  return null; // Null means passed rate limit check
}
