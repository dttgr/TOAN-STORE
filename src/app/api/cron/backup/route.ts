import { NextRequest, NextResponse } from 'next/server';
import { ResponseWrapper } from '@/lib/api/api-response';
import { db } from '@/lib/db/drizzle';
import { sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import { RedisLock } from '@/lib/redis/lock';

export const dynamic = 'force-dynamic';

const RETENTION_DAYS = 30;

/**
 * CRON API: Automated Daily Database Backup at 00:00 Midnight
 * Also automatically cleans up backup files older than 30 days.
 */
export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const cronSecret =
      req.headers.get('x-cron-secret') || (authHeader ? authHeader.replace('Bearer ', '') : '');

    if (cronSecret !== process.env.CRON_SECRET) {
      return ResponseWrapper.forbidden('Unauthorized CRON execution');
    }

    // [ASYNC-HIGH-01 FIX] Chống chạy trùng lặp sao lưu khi hệ thống chạy đa container
    const lockId = await RedisLock.acquire('cron:database_backup', 30 * 60 * 1000);
    if (!lockId) {
      return ResponseWrapper.success(
        { skipped: true, reason: 'Tác vụ sao lưu đang được thực thi trên máy chủ khác' },
        'Database backup is already running on another instance'
      );
    }

    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const fileName = `toan_store_auto_backup_${todayStr}.json`;
      const backupDir = path.join(process.cwd(), 'backups');

      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      const filePath = path.join(backupDir, fileName);

      // 1. Dump database tables to JSON backup file
      const [tables]: any[] = await db.execute(sql`SHOW TABLES`);
      const tableKey = Object.keys(tables[0])[0];
      const tableNames = tables.map((t: any) => t[tableKey]);

      const fullDump: Record<string, any[]> = {};
      for (const tName of tableNames) {
        try {
          const rows: any[] = await db.execute(sql.raw(`SELECT * FROM \`${tName}\``));
          fullDump[tName] = rows[0] || [];
        } catch {
          fullDump[tName] = [];
        }
      }

      fs.writeFileSync(filePath, JSON.stringify(fullDump, null, 2), 'utf8');

      // 2. Automatically clean up backup files older than 30 days
      const deletedFiles: string[] = [];
      const now = Date.now();
      const retentionMs = RETENTION_DAYS * 24 * 60 * 60 * 1000;

      const allFiles = fs.readdirSync(backupDir);
      for (const file of allFiles) {
        if (file.startsWith('toan_store_') && (file.endsWith('.json') || file.endsWith('.sql'))) {
          const targetPath = path.join(backupDir, file);
          const stats = fs.statSync(targetPath);
          const fileAgeMs = now - stats.mtimeMs;

          if (fileAgeMs > retentionMs) {
            try {
              fs.unlinkSync(targetPath);
              deletedFiles.push(file);
            } catch (e) {
              console.error(`Failed to delete old backup ${file}:`, e);
            }
          }
        }
      }

      return ResponseWrapper.success(
        {
          fileName,
          size: `${(fs.statSync(filePath).size / (1024 * 1024)).toFixed(2)} MB`,
          createdAt: new Date().toISOString(),
          deletedOldBackupsCount: deletedFiles.length,
          deletedFiles,
        },
        'Đã thực hiện sao lưu CSDL tự động 00:00 hàng ngày và dọn dẹp file cũ thành công'
      );
    } finally {
      await RedisLock.release('cron:database_backup', lockId);
    }
  } catch (error: any) {
    console.error('CRON Backup Error:', error);
    return ResponseWrapper.serverError('Lỗi server khi chạy sao lưu CSDL tự động', error);
  }
}
