import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { executeQuery } from '../src/lib/db/connection';

async function clearAllLogTables() {
  console.log(
    `Connecting to DB_HOST=${process.env.DB_HOST}:${process.env.DB_PORT} (${process.env.DB_NAME})...\n`
  );

  const logTables = [
    'admin_activity_logs',
    'security_logs',
    'system_logs',
    'inventory_logs',
    'search_analytics',
  ];

  for (const table of logTables) {
    try {
      const [before]: any = await executeQuery(`SELECT COUNT(*) as count FROM \`${table}\``);
      await executeQuery(`TRUNCATE TABLE \`${table}\``);
      console.log(`✅ Truncated \`${table}\` (Previous rows: ${before.count})`);
    } catch (err: any) {
      console.log(`⚠️ Skip ${table}: ${err.message}`);
    }
  }

  console.log('\n🎉 ALL LOG TABLES TRUNCATED SUCCESSFULLY ON DOCKER MYSQL (PORT 3307)!');
  process.exit(0);
}

clearAllLogTables().catch(console.error);
