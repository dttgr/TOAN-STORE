import dotenv from 'dotenv';
import path from 'path';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { executeQuery } from '../src/lib/db/connection';

function hashEmail(email: string): string {
  if (!email) return '';
  const normalized = email.toLowerCase().trim();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

async function main() {
  console.log('--- TESTING LOGIN FLOW FOR MANAGER ---');

  const email = 'manager@toanstore.com';
  const password = 'Thanhtoan6924@';
  const emailHash = hashEmail(email);

  console.log('Searching admin_users for email_hash:', emailHash);

  const [user]: any = await executeQuery(
    `SELECT id, username, email, password, is_active, failed_login_attempts, lockout_until, token_version, role_id FROM admin_users WHERE email_hash = ? AND is_active = 1`,
    [emailHash]
  );

  if (!user) {
    console.error('❌ User NOT found by email_hash!');
    process.exit(1);
  }

  console.log('✅ User found:', {
    id: user.id,
    username: user.username,
    role_id: user.role_id,
    token_version: user.token_version,
  });

  const isPasswordValid = await bcrypt.compare(password, user.password || '');
  console.log('🔑 Password Comparison:', isPasswordValid ? '✅ VALID (MATCH)' : '❌ INVALID');

  process.exit(0);
}

main().catch(console.error);
