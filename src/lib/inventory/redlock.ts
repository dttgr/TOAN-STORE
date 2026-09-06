import { getRedisConnection } from '@/lib/redis/redis';
import crypto from 'crypto';

/**
 * Enterprise Distributed Lock Engine (Redis Redlock Pattern)
 * Ngăn chặn tuyệt đối Race Condition (tranh chấp dữ liệu) khi 10,000 khách hàng
 * bấm mua hàng Flash Sale hoặc áp dụng Thẻ Gift Card cùng 1 giây.
 */
export class DistributedLock {
  private key: string;
  private value: string;
  private ttlMs: number;
  private acquired: boolean = false;

  constructor(lockKey: string, ttlMs: number = 5000) {
    this.key = `locks:${lockKey}`;
    this.value = crypto.randomBytes(16).toString('hex');
    this.ttlMs = ttlMs;
  }

  /**
   * Thử lấy khóa phân tán (Distributed Lock) trong kho thời gian quy định
   */
  async acquire(timeoutMs: number = 3000, retryDelayMs: number = 100): Promise<boolean> {
    const startTime = Date.now();
    const redis = getRedisConnection();

    while (Date.now() - startTime < timeoutMs) {
      try {
        // SET key value PX ttlMs NX (Chỉ set nếu key chưa tồn tại - Atomic operation)
        const result = await redis.set(this.key, this.value, 'PX', this.ttlMs, 'NX');
        if (result === 'OK') {
          this.acquired = true;
          return true;
        }
      } catch (error) {
        console.warn(`[DistributedLock] Redis set failed for ${this.key}, retrying...`, error);
      }

      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }

    return false;
  }

  /**
   * Giải phóng khóa phân tán (Atomic Release qua Lua Script)
   */
  async release(): Promise<boolean> {
    if (!this.acquired) return false;

    const redis = getRedisConnection();
    // Lua script đảm bảo chỉ giải phóng nếu giá trị ngẫu nhiên (value) khớp với khóa đã tạo
    const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;

    try {
      const result = await redis.eval(luaScript, 1, this.key, this.value);
      this.acquired = false;
      return result === 1;
    } catch (error) {
      console.error(`[DistributedLock] Failed to release lock ${this.key}:`, error);
      return false;
    }
  }
}

/**
 * Helper bọc thực thi hàm trong Distributed Lock tự động mở khóa
 */
export async function withDistributedLock<T>(
  lockKey: string,
  fn: () => Promise<T>,
  ttlMs: number = 5000,
  timeoutMs: number = 3000
): Promise<T> {
  const lock = new DistributedLock(lockKey, ttlMs);
  const acquired = await lock.acquire(timeoutMs);

  if (!acquired) {
    throw new Error(`[LOCK_TIMEOUT] Không thể lấy khóa ${lockKey} do hệ thống đang quá tải.`);
  }

  try {
    return await fn();
  } finally {
    await lock.release();
  }
}
