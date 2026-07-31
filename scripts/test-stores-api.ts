import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { executeQuery } from '../src/lib/db/connection';

async function main() {
  console.log('--- TESTING STORES DB QUERIES ---');
  try {
    const stores: any = await executeQuery(`SELECT * FROM stores ORDER BY id ASC`);
    console.log(`✅ Stores fetched: ${stores.length} rows`);

    const hours: any = await executeQuery(`SELECT * FROM store_hours`);
    console.log(`✅ Store Hours fetched: ${hours.length} rows`);

    const data = stores.map((store: any) => {
      const h = hours.filter((x: any) => x.store_id === store.id);
      return { ...store, hours: h };
    });

    console.log('Sample Store Data:', JSON.stringify(data[0], null, 2));
  } catch (err: any) {
    console.error('❌ Error executing stores queries:', err);
  }
  process.exit(0);
}

main().catch(console.error);
