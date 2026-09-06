import { getRedisConnection } from './redis';

/**
 * Tiện ích quản lý bộ nhớ đệm (Cache) sử dụng Redis.
 * Giúp tăng tốc độ phản hồi API bằng cách lưu trữ kết quả truy vấn đắt đỏ.
 */

const CACHE_PREFIX = 'toan:';
const DEFAULT_TTL = 3600; // 1 hour in seconds

interface LocalCacheEntry {
  value: any;
  expiresAt: number;
}
const localCache = new Map<string, LocalCacheEntry>();
// [PERF-FIX] Cap in-memory fallback cache to prevent unbounded memory growth
// when Redis is unavailable. Oldest entries evicted once limit is reached.
const MAX_LOCAL_CACHE_SIZE = 1000;

function isCacheReady(): ReturnType<typeof getRedisConnection> | null {
  try {
    const redis = getRedisConnection();
    return redis && redis.status === 'ready' ? redis : null;
  } catch {
    return null;
  }
}

/**
 * Lấy dữ liệu từ Cache.
 * Trả về `null` nếu không tìm thấy hoặc có lỗi parse JSON.
 */
export async function getCache<T>(key: string): Promise<T | null> {
  try {
    const redis = isCacheReady();
    if (!redis) {
      const entry = localCache.get(key);
      if (entry) {
        if (entry.expiresAt > Date.now()) {
          return entry.value as T;
        }
        localCache.delete(key); // Hết hạn
      }
      return null;
    }

    const data = await redis.get(CACHE_PREFIX + key);
    if (!data) return null;
    return JSON.parse(data) as T;
  } catch (error) {
    console.error(`Cache Get Error [${key}]:`, error);
    return null;
  }
}

/**
 * Lưu dữ liệu vào Cache với thời gian sống (TTL) mặc định là 1 giờ.
 */
export async function setCache(
  key: string,
  data: any,
  ttlSeconds: number = DEFAULT_TTL
): Promise<void> {
  try {
    const redis = isCacheReady();
    if (!redis) {
      // Evict oldest entries if over size limit (LRU-style)
      if (localCache.size >= MAX_LOCAL_CACHE_SIZE) {
        const firstKey = localCache.keys().next().value;
        if (firstKey !== undefined) localCache.delete(firstKey);
      }
      localCache.set(key, {
        value: data,
        expiresAt: Date.now() + ttlSeconds * 1000,
      });
      return;
    }

    await redis.set(CACHE_PREFIX + key, JSON.stringify(data), 'EX', ttlSeconds);
  } catch (error) {
    console.error(`Cache Set Error [${key}]:`, error);
  }
}

/**
 * Xóa một khóa cụ thể khỏi Cache (Thường gọi sau khi Database có sự thay đổi).
 */
export async function invalidateCache(key: string): Promise<void> {
  try {
    const redis = isCacheReady();
    if (!redis) {
      localCache.delete(key);
      return;
    }

    await redis.del(CACHE_PREFIX + key);
  } catch (error) {
    console.error(`Cache Invalidate Error [${key}]:`, error);
  }
}

/**
 * Xóa Cache theo mẫu (Pattern).
 * Ví dụ: 'products:*' sẽ xóa toàn bộ cache liên quan đến sản phẩm.
 */
export async function invalidateCachePattern(pattern: string): Promise<void> {
  try {
    const redis = isCacheReady();
    if (!redis) {
      const regexPattern = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
      for (const k of localCache.keys()) {
        if (regexPattern.test(k)) {
          localCache.delete(k);
        }
      }
      return;
    }

    let cursor = '0';
    const keysToDelete: string[] = [];
    do {
      const [newCursor, foundKeys] = await redis.scan(
        cursor,
        'MATCH',
        CACHE_PREFIX + pattern,
        'COUNT',
        250
      );
      cursor = newCursor;
      if (foundKeys.length > 0) {
        keysToDelete.push(...foundKeys);
      }
    } while (cursor !== '0');

    if (keysToDelete.length > 0) {
      const chunkSize = 100;
      for (let i = 0; i < keysToDelete.length; i += chunkSize) {
        const chunk = keysToDelete.slice(i, i + chunkSize);
        await redis.del(...chunk);
      }
    }
  } catch (error) {
    console.error(`Cache Invalidate Pattern Error [${pattern}]:`, error);
  }
}

/**
 * Xóa Cache liên quan đến một Sản phẩm cụ thể.
 * Tự động xóa: Detail, List và Search Result.
 */
export async function invalidateProductCache(productId: number | string): Promise<void> {
  await Promise.all([
    invalidateCache(`product:detail:${productId}`),
    invalidateCachePattern('products:list:*'),
    invalidateCachePattern('search:query:*'),
    invalidateCachePattern('recommendations:*'),
  ]);
}
