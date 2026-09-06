import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { db } from '@/lib/db/drizzle';
import { sql } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const RETENTION_DAYS = 30;

/**
 * API Quản lý Sao lưu CSDL (Database Backup Manager)
 */
export async function GET(req: NextRequest) {
  try {
    const admin = await requirePermission('read:settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền truy cập sao lưu');

    // Fetch database tables metadata as lightweight backup inspection
    const tables: any[] = await db.execute(sql`SHOW TABLE STATUS`);

    const tableSummary = (tables[0] as any[]).map((row: any) => ({
      name: row.Name,
      rows: row.Rows,
      dataLength: row.Data_length,
      updateTime: row.Update_time,
    }));

    // Calculate real database size dynamically from SHOW TABLE STATUS
    const totalBytes = (tables[0] as any[]).reduce(
      (sum: number, row: any) =>
        sum + (Number(row.Data_length || 0) + Number(row.Index_length || 0)),
      0
    );
    const dbSizeMB = (totalBytes / (1024 * 1024)).toFixed(2);

    // Scan physical backup files from private backups/ directory
    const backupDir = path.join(process.cwd(), 'backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const files = fs.readdirSync(backupDir);
    const now = Date.now();
    const retentionMs = RETENTION_DAYS * 24 * 60 * 60 * 1000;
    const deletedFiles: string[] = [];

    // Auto-clean files older than 30 days
    const backupFiles = files.filter((f) => {
      if (f.startsWith('toan_store_') && (f.endsWith('.sql') || f.endsWith('.json'))) {
        const filePath = path.join(backupDir, f);
        const stats = fs.statSync(filePath);
        if (now - stats.mtimeMs > retentionMs) {
          try {
            fs.unlinkSync(filePath);
            deletedFiles.push(f);
            return false;
          } catch {
            return true;
          }
        }
        return true;
      }
      return false;
    });

    const realBackups = backupFiles.map((fileName) => {
      const filePath = path.join(backupDir, fileName);
      const stats = fs.statSync(filePath);
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
      const isSql = fileName.endsWith('.sql');
      const isAuto = fileName.includes('auto');

      return {
        id: `bk_${fileName}`,
        fileName,
        size: `${sizeMB} MB`,
        createdAt:
          stats.birthtime || stats.mtime
            ? new Date(stats.birthtime || stats.mtime).toISOString()
            : new Date().toISOString(),
        type: isAuto
          ? 'Auto Daily Backup (00:00)'
          : isSql
            ? 'Live DB Snapshot'
            : 'Manual JSON Backup',
      };
    });

    // Query recent audit logs for backup actions
    const { adminActivityLogs, adminUsers } = await import('@/lib/db/schema');
    const { inArray, desc, eq } = await import('drizzle-orm');

    let auditLogs: any[] = [];
    try {
      const rawLogs = await db
        .select({
          id: adminActivityLogs.id,
          action: adminActivityLogs.action,
          adminUserId: adminActivityLogs.adminUserId,
          entityId: adminActivityLogs.entityId,
          newValues: adminActivityLogs.newValues,
          createdAt: adminActivityLogs.createdAt,
          adminEmail: adminUsers.email,
          adminName: adminUsers.fullName,
        })
        .from(adminActivityLogs)
        .leftJoin(adminUsers, eq(adminActivityLogs.adminUserId, adminUsers.id))
        .where(
          inArray(adminActivityLogs.action, [
            'CREATE_DB_BACKUP',
            'DELETE_DB_BACKUP',
            'DOWNLOAD_DB_BACKUP',
            'RESTORE_DB_BACKUP',
            'RESTORE_DB_BACKUP_FAILED',
          ])
        )
        .orderBy(desc(adminActivityLogs.createdAt))
        .limit(15);

      auditLogs = rawLogs.map((log) => ({
        id: log.id,
        action: log.action,
        fileName: (log.newValues as any)?.fileName || log.entityId || 'N/A',
        adminName: log.adminName || log.adminEmail || `Admin #${log.adminUserId}`,
        createdAt: log.createdAt ? new Date(log.createdAt).toISOString() : new Date().toISOString(),
      }));
    } catch {
      auditLogs = [];
    }

    return ResponseWrapper.success(
      {
        backups: realBackups,
        tables: tableSummary,
        totalSizeMB: dbSizeMB,
        deletedOldFiles: deletedFiles,
        auditLogs,
      },
      'Lấy thông tin sao lưu CSDL thành công'
    );
  } catch (error: any) {
    console.error('Backup GET Error:', error);
    return ResponseWrapper.serverError('Lỗi server khi lấy dữ liệu sao lưu', error);
  }
}

function escapeSqlVal(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  const str = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return `'${str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\x00/g, '\\0').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\x1a/g, '\\Z')}'`;
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requirePermission('write:settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền tạo bản sao lưu CSDL');

    const body = await req.json().catch(() => ({}));
    const format = (
      body.format ||
      new URL(req.url).searchParams.get('format') ||
      'json'
    ).toLowerCase();
    const isSql = format === 'sql';

    const timestamp = Date.now();
    const dateStr = new Date().toISOString().split('T')[0];
    const ext = isSql ? 'sql' : 'json';
    const fileName = `toan_store_manual_backup_${dateStr}_${timestamp}.${ext}`;
    const backupId = `bk_manual_${timestamp}`;

    // Lấy toàn bộ danh sách bảng
    const [tables]: any[] = await db.execute(sql`SHOW TABLES`);
    const tableKey = Object.keys(tables[0])[0];
    const tableNames = tables.map((t: any) => t[tableKey]);

    const backupDir = path.join(process.cwd(), 'backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    const filePath = path.join(backupDir, fileName);

    if (isSql) {
      // === TẠO FILE SQL SNAPSHOT ===
      let sqlDump = `-- TOAN STORE MySQL Snapshot\n-- Created: ${new Date().toISOString()}\n\nSET FOREIGN_KEY_CHECKS = 0;\n\n`;
      for (const tName of tableNames) {
        try {
          const [createTableResult]: any[] = await db.execute(
            sql.raw(`SHOW CREATE TABLE \`${tName}\``)
          );
          const createSql = createTableResult[0]?.['Create Table'] || '';
          sqlDump += `--\n-- Table: \`${tName}\`\n--\nDROP TABLE IF EXISTS \`${tName}\`;\n${createSql};\n\n`;

          const rows: any[] = await db.execute(sql.raw(`SELECT * FROM \`${tName}\``));
          const tableRows = rows[0] || [];
          if (tableRows.length > 0) {
            const cols = Object.keys(tableRows[0])
              .map((c) => `\`${c}\``)
              .join(', ');
            for (let i = 0; i < tableRows.length; i += 100) {
              const batch = tableRows.slice(i, i + 100);
              const valStrings = batch
                .map(
                  (r: any) =>
                    `(${Object.keys(tableRows[0])
                      .map((k: string) => escapeSqlVal(r[k]))
                      .join(', ')})`
                )
                .join(',\n');
              sqlDump += `INSERT INTO \`${tName}\` (${cols}) VALUES\n${valStrings};\n\n`;
            }
          }
        } catch (tblErr) {
          console.error(`Error dumping table ${tName}:`, tblErr);
        }
      }
      sqlDump += `SET FOREIGN_KEY_CHECKS = 1;\n`;
      fs.writeFileSync(filePath, sqlDump, 'utf8');
    } else {
      // === TẠO FILE JSON BACKUP ===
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
    }

    const stats = fs.statSync(filePath);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    const createdAt =
      stats.birthtime || stats.mtime
        ? new Date(stats.birthtime || stats.mtime).toISOString()
        : new Date().toISOString();

    await logAdminAction(
      admin.userId,
      'CREATE_DB_BACKUP',
      'system',
      backupId,
      null,
      { fileName, size: `${sizeMB} MB`, createdAt, format: isSql ? 'SQL' : 'JSON' },
      req
    );

    return ResponseWrapper.success(
      {
        id: backupId,
        fileName,
        size: `${sizeMB} MB`,
        createdAt,
        type: isSql ? 'Live DB Snapshot (SQL)' : 'Manual JSON Backup',
      },
      `Đã khởi tạo bản sao lưu CSDL (${isSql ? 'SQL' : 'JSON'}) thành công!`
    );
  } catch (error: any) {
    console.error('Backup POST Error:', error);
    return ResponseWrapper.serverError('Lỗi server khi tạo bản sao lưu', error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requirePermission('write:settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xóa bản sao lưu CSDL');

    const { searchParams } = new URL(req.url);
    const fileName = searchParams.get('fileName');

    if (!fileName) {
      return ResponseWrapper.badRequest('Tên file không hợp lệ');
    }

    const publicDir = path.join(process.cwd(), 'public');
    const filePath = path.join(publicDir, path.basename(fileName));

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      await logAdminAction(
        admin.userId,
        'DELETE_DB_BACKUP',
        'system',
        fileName,
        { fileName },
        null,
        req
      );
      return ResponseWrapper.success(null, `Đã xóa file sao lưu ${fileName} thành công`);
    } else {
      return ResponseWrapper.notFound('Không tìm thấy file sao lưu trên đĩa');
    }
  } catch (error: any) {
    console.error('Backup DELETE Error:', error);
    return ResponseWrapper.serverError('Lỗi server khi xóa file sao lưu', error);
  }
}
