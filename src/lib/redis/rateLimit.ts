import { getRedisConnection } from './redis';

interface RateLimitConfig {
  limit: number; // Maximum requests
  window: number; // Window size in seconds
}

// Memory fallback store if Redis is unavailable
const memoryFallbackStore = new Map<string, number[]>();

export class RedisRateLimiter {
  /**
   * Check rate limit using Sliding Window algorithm with Redis & in-memory fallback.
   */
  static async check(key: string, config: RateLimitConfig = { limit: 60, window: 60 }) {
    const now = Date.now();
    const windowStart = now - config.window * 1000;
    const redisKey = `ratelimit:${key}`;

    try {
      const redis = getRedisConnection();
      if (redis && redis.status === 'ready') {
        const pipeline = redis.pipeline();
        pipeline.zremrangebyscore(redisKey, 0, windowStart);
        pipeline.zadd(redisKey, now, `${now}-${Math.random().toString(36).substring(2, 7)}`);
        pipeline.zcard(redisKey);
        pipeline.expire(redisKey, config.window + 1);

        const results = await pipeline.exec();
        if (results && results[2]?.[1] !== undefined) {
          const count = results[2][1] as number;
          const success = count <= config.limit;
          const remaining = Math.max(0, config.limit - count);
          const reset = now + config.window * 1000;

          return { success, remaining, reset, limit: config.limit };
        }
      }
    } catch (e) {
      console.warn('[RateLimiter] Redis rate limit check failed, falling back to memory:', e);
    }

    // --- In-Memory Fallback ---
    let timestamps = memoryFallbackStore.get(key) || [];
    timestamps = timestamps.filter((ts) => ts > windowStart);
    timestamps.push(now);
    memoryFallbackStore.set(key, timestamps);

    const count = timestamps.length;
    const success = count <= config.limit;
    const remaining = Math.max(0, config.limit - count);
    const reset = now + config.window * 1000;

    return { success, remaining, reset, limit: config.limit };
  }

  /**
   * 1. Rate Limit Đăng nhập (Auth Login Rate Limit)
   * Tối đa 5 lần thử / 15 phút (900s) per IP + User Identity
   */
  static async checkLoginLimit(ip: string, identity: string) {
    const cleanIdentity = identity.trim().toLowerCase();
    const key = `login:${ip}:${cleanIdentity}`;
    return this.check(key, { limit: 5, window: 900 });
  }

  /**
   * 2. Rate Limit Quên Mật Khẩu (Forgot Password Limit)
   * Tối đa 3 yêu cầu / 1 giờ (3600s) per Email
   */
  static async checkForgotPasswordLimit(email: string) {
    const cleanEmail = email.trim().toLowerCase();
    const key = `forgot-pwd:${cleanEmail}`;
    return this.check(key, { limit: 3, window: 3600 });
  }

  /**
   * 3. Rate Limit Thanh toán (Checkout Limit)
   * Tối đa 10 đơn hàng / 1 phút (60s) per IP + User ID
   */
  static async checkCheckoutLimit(ip: string, userIdOrSession: string) {
    const key = `checkout:${ip}:${userIdOrSession}`;
    return this.check(key, { limit: 10, window: 60 });
  }

  /**
   * Create middleware-friendly response headers
   */
  static getHeaders(result: { remaining: number; reset: number; limit: number }) {
    return {
      'X-RateLimit-Limit': result.limit.toString(),
      'X-RateLimit-Remaining': result.remaining.toString(),
      'X-RateLimit-Reset': Math.ceil(result.reset / 1000).toString(),
      'Retry-After': Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)).toString(),
    };
  }
}
