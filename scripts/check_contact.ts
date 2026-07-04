import dotenv from 'dotenv';
import path from 'path';

// Load env explicitly using absolute path to workspace root
const resultEnv = dotenv.config({ path: path.resolve(process.cwd(), '.env') });
console.log(
  'Dotenv Load Result:',
  resultEnv.error ? 'Error: ' + resultEnv.error.message : 'Success'
);
console.log('process.env.DB_HOST =', process.env.DB_HOST);
console.log('process.env.DB_PORT =', process.env.DB_PORT);
console.log('process.env.DB_USER =', process.env.DB_USER);

import { db } from '../src/lib/db/drizzle';
import { contactMessages } from '../src/lib/db/schema';

async function test() {
  try {
    console.log('Testing inserting into contactMessages...');
    const result = await db.insert(contactMessages).values({
      name: 'Test Name Docker 2',
      email: 'test_docker2@example.com',
      subject: 'Test Subject Docker 2',
      message: 'Test Message that is long enough in Docker 2',
      status: 'new',
    });
    console.log('Result:', result);
  } catch (error) {
    console.error('Error:', error);
  }
  process.exit(0);
}

test();
