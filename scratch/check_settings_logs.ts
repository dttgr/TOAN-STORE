import 'dotenv/config';
import { db } from '../src/lib/db/drizzle';
import { adminActivityLogs } from '../src/lib/db/schema';
import { or, eq, like } from 'drizzle-orm';

async function main() {
  const logs = await db.select().from(adminActivityLogs).limit(20);
  console.log('Total logs count:', logs.length);
  console.log('Recent logs sample:', logs);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
