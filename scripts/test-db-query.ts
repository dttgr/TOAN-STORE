import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
import { db } from '@/lib/db/drizzle';
import { orders } from '@/lib/db/schema';
import { sql } from 'drizzle-orm';

async function main() {
  const start = Date.now();
  console.log('Querying orders count with Drizzle...');
  const res = await db.select({ count: sql`count(*)` }).from(orders);
  console.log(`✅ SUCCESS in ${Date.now() - start}ms! Total orders: ${res[0].count}`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Error querying:', err);
  process.exit(1);
});
