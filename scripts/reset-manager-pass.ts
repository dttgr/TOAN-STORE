import dotenv from 'dotenv';
import path from 'path';
import bcrypt from 'bcrypt';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { executeQuery } from '../src/lib/db/connection';

async function main() {
  console.log(`Connecting to MySQL DB_HOST=${process.env.DB_HOST}:${process.env.DB_PORT}...`);

  // 1. Clear test data in flash_sales, flash_sale_items, coupons, coupon_usage, external_api_keys, data_requests
  const tablesToClear = [
    'flash_sale_items',
    'flash_sales',
    'coupon_usage',
    'coupons',
    'external_api_keys',
    'data_requests',
  ];

  await executeQuery('SET FOREIGN_KEY_CHECKS = 0');
  for (const table of tablesToClear) {
    try {
      const [before]: any = await executeQuery(`SELECT COUNT(*) as count FROM \`${table}\``);
      await executeQuery(`TRUNCATE TABLE \`${table}\``);
      console.log(`✅ Truncated \`${table}\` (Previous count: ${before.count})`);
    } catch (err: any) {
      console.error(`⚠️ Error truncating ${table}:`, err.message);
    }
  }
  await executeQuery('SET FOREIGN_KEY_CHECKS = 1');

  // 2. Hash new password Thanhtoan6924@ for manager@toanstore.com
  const newPassword = 'Thanhtoan6924@';
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  const updateResult: any = await executeQuery(
    `UPDATE admin_users SET password = ?, is_active = 1, failed_login_attempts = 0, lockout_until = NULL WHERE email = 'manager@toanstore.com' OR username = 'manager'`,
    [hashedPassword]
  );

  console.log(
    `\n✅ Updated password for manager@toanstore.com! (Affected rows: ${updateResult.affectedRows})`
  );

  // Verify manager user status
  const [manager]: any = await executeQuery(
    `SELECT id, username, email, is_active FROM admin_users WHERE username = 'manager' OR email = 'manager@toanstore.com'`
  );
  console.log('👤 Manager Account Status:', manager);

  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
