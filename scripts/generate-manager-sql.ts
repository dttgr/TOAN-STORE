import dotenv from 'dotenv';
import path from 'path';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

function hashEmail(email: string): string {
  if (!email) return '';
  const normalized = email.toLowerCase().trim();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

async function main() {
  const email = 'manager@toanstore.com';
  const rawPass = 'Thanhtoan6924@';

  const emailHash = hashEmail(email);
  const passwordHash = await bcrypt.hash(rawPass, 10);

  console.log('Target Email:', email);
  console.log('Email Hash:', emailHash);
  console.log('Password Hash:', passwordHash);

  // Print docker mysql command to execute directly
  const sql = `UPDATE admin_users SET email = '${email}', email_hash = '${emailHash}', password = '${passwordHash}', is_active = 1, failed_login_attempts = 0, lockout_until = NULL WHERE username = 'manager' OR id = 2;`;

  console.log('\nSQL Command to execute:');
  console.log(sql);
}

main().catch(console.error);
