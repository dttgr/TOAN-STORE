import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function checkRMATables() {
  const { db } = await import('@/lib/db/drizzle');
  const { sql } = await import('drizzle-orm');

  try {
    const [tables] = await db.execute(sql`SHOW TABLES LIKE '%return%'`);
    console.log('Return tables:', tables);
  } catch (e: any) {
    console.log('Error searching return tables:', e.message);
  }

  try {
    const [tables2] = await db.execute(sql`SHOW TABLES LIKE '%refund%'`);
    console.log('Refund tables:', tables2);
  } catch (e: any) {
    console.log('Error searching refund tables:', e.message);
  }

  try {
    const [cols] = await db.execute(sql`DESCRIBE return_exchange_requests`);
    console.log('return_exchange_requests cols:', cols);
  } catch (e: any) {
    console.log('return_exchange_requests error:', e.message);
  }

  try {
    const [cols2] = await db.execute(sql`DESCRIBE refund_requests`);
    console.log('refund_requests cols:', cols2);
  } catch (e: any) {
    console.log('refund_requests error:', e.message);
  }

  process.exit(0);
}

checkRMATables().catch(console.error);
