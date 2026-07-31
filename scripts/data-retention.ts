/**
 * TOAN STORE — Data Retention Cleanup Script
 * ================================================================
 * Dọn dẹp dữ liệu cũ để tránh database phình to vô hạn.
 *
 * Cách chạy:
 *   npx tsx scripts/data-retention.ts
 *
 * Cấu hình cron:
 *   0 3 * * 0  npx tsx /app/scripts/data-retention.ts  (Mỗi Chủ nhật lúc 3h sáng)
 * ================================================================
 */

import { db } from '../src/lib/db/drizzle';
import { sql } from 'drizzle-orm';

async function runRetention() {
  console.log(`[${new Date().toISOString()}] Starting data retention cleanup...`);

  // 1. Xóa searchAnalytics > 90 ngày
  try {
    const searchResult = await db.execute(
      sql`DELETE FROM search_analytics WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY)`
    );
    console.log(
      `✅ search_analytics: Đã xóa ${(searchResult as any)[0]?.affectedRows || 0} bản ghi cũ hơn 90 ngày`
    );
  } catch (error) {
    console.error('❌ Lỗi khi xóa search_analytics:', error);
  }

  // 2. Xóa securityLogs > 180 ngày
  try {
    const securityResult = await db.execute(
      sql`DELETE FROM security_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL 180 DAY)`
    );
    console.log(
      `✅ security_logs: Đã xóa ${(securityResult as any)[0]?.affectedRows || 0} bản ghi cũ hơn 180 ngày`
    );
  } catch (error) {
    console.error('❌ Lỗi khi xóa security_logs:', error);
  }

  // 3. Xóa admin_activity_logs > 365 ngày
  try {
    const auditResult = await db.execute(
      sql`DELETE FROM admin_activity_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL 365 DAY)`
    );
    console.log(
      `✅ admin_activity_logs: Đã xóa ${(auditResult as any)[0]?.affectedRows || 0} bản ghi cũ hơn 365 ngày`
    );
  } catch (error) {
    console.error('❌ Lỗi khi xóa admin_activity_logs:', error);
  }

  // 4. Xóa expired stock reservations
  try {
    const reservationResult = await db.execute(
      sql`DELETE FROM stock_reservations WHERE expires_at < NOW()`
    );
    console.log(
      `✅ stock_reservations: Đã xóa ${(reservationResult as any)[0]?.affectedRows || 0} reservation hết hạn`
    );
  } catch (error) {
    console.error('❌ Lỗi khi xóa stock_reservations:', error);
  }

  // 5. Xóa ip_blocklist entries đã hết hạn
  try {
    const blocklistResult = await db.execute(
      sql`DELETE FROM ip_blocklist WHERE blocked_until IS NOT NULL AND blocked_until < NOW()`
    );
    console.log(
      `✅ ip_blocklist: Đã xóa ${(blocklistResult as any)[0]?.affectedRows || 0} IP block hết hạn`
    );
  } catch (error) {
    console.error('❌ Lỗi khi xóa ip_blocklist:', error);
  }

  console.log(`[${new Date().toISOString()}] Data retention cleanup completed.`);
  process.exit(0);
}

runRetention().catch((err) => {
  console.error('Fatal error in data retention:', err);
  process.exit(1);
});
