import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { getRedisConnection } from '../src/lib/redis/redis';

async function main() {
  try {
    const redis = getRedisConnection();
    const keys = await redis.keys('admin_auth:*');
    console.log(`Found ${keys.length} admin_auth Redis keys to clear:`, keys);
    if (keys.length > 0) {
      await redis.del(...keys);
      console.log('✅ Cleared all admin_auth Redis cache keys!');
    }
  } catch (err: any) {
    console.log('Redis clear info:', err.message);
  }
  process.exit(0);
}

main().catch(console.error);
