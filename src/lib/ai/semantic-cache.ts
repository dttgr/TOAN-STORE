import { createHash } from 'crypto';
import { getRedisConnection } from '@/lib/redis/redis';

/**
 * AI Query Caching Layer using Redis
 * Hashes user prompts to cache common customer service responses (policies, shipping, store info)
 * and eliminate redundant Gemini API calls.
 */
export class AISemanticCache {
  private static generateKey(prompt: string): string {
    const normalized = prompt.trim().toLowerCase().replace(/\s+/g, ' ');
    // SHA-256 thay MD5 — tránh collision risk
    const hash = createHash('sha256').update(normalized).digest('hex').slice(0, 40);
    return `ai_cache:${hash}`;
  }

  /**
   * Get cached AI response for a prompt
   */
  static async get(prompt: string): Promise<string | null> {
    try {
      const redis = getRedisConnection();
      const key = this.generateKey(prompt);
      return await redis.get(key);
    } catch (error) {
      console.error('AISemanticCache GET Error:', error);
      return null;
    }
  }

  /**
   * Set cached AI response with TTL (Default 12 hours = 43200s)
   */
  static async set(
    prompt: string,
    responseText: string,
    ttlSeconds: number = 43200
  ): Promise<void> {
    try {
      const redis = getRedisConnection();
      const key = this.generateKey(prompt);
      await redis.set(key, responseText, 'EX', ttlSeconds);
    } catch (error) {
      console.error('AISemanticCache SET Error:', error);
    }
  }
}
