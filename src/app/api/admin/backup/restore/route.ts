import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { db } from '@/lib/db/drizzle';
import { sql } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';
import bcrypt from 'bcrypt';
import { adminUsers } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// Bảng hệ thống cần bỏ qua khi restore
const SKIP_TABLES = new Set(['admin_activity_logs']);

// Thứ tự restore: cha trước con sau
const RESTORE_ORDER_HINTS: string[] = [
  'admin_roles',
  'admin_users',
  'categories',
  'products',
  'product_variants',
  'users',
  'orders',
  'order_items',
];

/** Escape một giá trị an toàn để nhúng vào SQL (không dùng parameterized) */
function escapeValue(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  // Stringify object/array thành JSON string
  const str = typeof v === 'object' ? JSON.stringify(v) : String(v);
  // Escape single quotes
  return `'${str.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\x00/g, '\\0').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\x1a/g, '\\Z')}'`;
}

/**
 * POST /api/admin/backup/restore
 * multipart/form-data: { file: File (JSON), password: string }
 * Yêu cầu Super Admin (roleId === 1)
 */
export async function POST(req: NextRequest) {
  try {
    const admin = await requirePermission('write:settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền khôi phục CSDL');

    const [adminRow] = await db
      .select({
        roleId: adminUsers.roleId,
        password: adminUsers.password,
        fullName: adminUsers.fullName,
      })
      .from(adminUsers)
      .where(eq(adminUsers.id, admin.userId))
      .limit(1);

    if (!adminRow) return ResponseWrapper.forbidden('Không tìm thấy tài khoản admin');
    if (adminRow.roleId !== 1)
      return ResponseWrapper.forbidden('Chỉ Super Admin (Cấp 1) mới có thể khôi phục CSDL');

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return ResponseWrapper.badRequest('Yêu cầu phải gửi dạng multipart/form-data');
    }

    const password = formData.get('password') as string | null;
    const file = formData.get('file') as File | null;
    if (!password || !file)
      return ResponseWrapper.badRequest(
        'Thiếu thông tin: cần cung cấp mật khẩu và file backup JSON'
      );

    if (!adminRow.password) return ResponseWrapper.serverError('Tài khoản admin chưa có mật khẩu');

    const isPasswordValid = await bcrypt.compare(password, adminRow.password);
    if (!isPasswordValid) {
      await logAdminAction(
        admin.userId,
        'RESTORE_DB_BACKUP_FAILED',
        'system',
        'auth_failed',
        null,
        { reason: 'Sai mật khẩu xác nhận', fileAttempted: file.name },
        req
      );
      return ResponseWrapper.badRequest('Mật khẩu xác nhận không đúng. Thao tác bị từ chối.');
    }

    const isSqlFile = file.name.toLowerCase().endsWith('.sql');
    const isJsonFile = file.name.toLowerCase().endsWith('.json');

    if (!isSqlFile && !isJsonFile) {
      return ResponseWrapper.badRequest('Chỉ chấp nhận file backup có định dạng .json hoặc .sql');
    }

    const fileContent = await file.text();
    const results: {
      table: string;
      rowsRestored: number;
      status: 'ok' | 'error';
      error?: string;
    }[] = [];

    await db.execute(sql`SET FOREIGN_KEY_CHECKS = 0`);

    try {
      if (isJsonFile) {
        // === RESTORE TỪ FILE JSON ===
        let backupData: Record<string, any[]>;
        try {
          backupData = JSON.parse(fileContent);
        } catch {
          return ResponseWrapper.badRequest('File JSON không hợp lệ — không thể parse dữ liệu');
        }
        if (typeof backupData !== 'object' || Array.isArray(backupData)) {
          return ResponseWrapper.badRequest('Cấu trúc file JSON backup không đúng định dạng');
        }

        const [currentTablesRaw]: any[] = await db.execute(sql`SHOW TABLES`);
        const currentTableNames = new Set<string>(
          (currentTablesRaw as any[]).map((row: any) => Object.values(row)[0] as string)
        );

        const tablesToRestore = Object.keys(backupData).filter(
          (t) => currentTableNames.has(t) && !SKIP_TABLES.has(t)
        );
        if (tablesToRestore.length === 0) {
          return ResponseWrapper.badRequest(
            'File backup không chứa bảng nào khớp với CSDL hiện tại'
          );
        }

        const orderedTables = [
          ...RESTORE_ORDER_HINTS.filter((t) => tablesToRestore.includes(t)),
          ...tablesToRestore.filter((t) => !RESTORE_ORDER_HINTS.includes(t)),
        ];

        for (const tableName of orderedTables) {
          const rows = backupData[tableName];
          try {
            if (!Array.isArray(rows)) {
              results.push({
                table: tableName,
                rowsRestored: 0,
                status: 'error',
                error: 'Dữ liệu không phải array',
              });
              continue;
            }
            await db.execute(sql.raw(`TRUNCATE TABLE \`${tableName}\``));
            if (rows.length === 0) {
              results.push({ table: tableName, rowsRestored: 0, status: 'ok' });
              continue;
            }

            const BATCH_SIZE = 200;
            const columns = Object.keys(rows[0]);
            const escapedCols = columns.map((c) => `\`${c}\``).join(', ');
            let totalInserted = 0;

            for (let i = 0; i < rows.length; i += BATCH_SIZE) {
              const batch = rows.slice(i, i + BATCH_SIZE);
              const valueRows = batch
                .map((row) => `(${columns.map((col) => escapeValue(row[col])).join(', ')})`)
                .join(', ');

              await db.execute(
                sql.raw(`INSERT INTO \`${tableName}\` (${escapedCols}) VALUES ${valueRows}`)
              );
              totalInserted += batch.length;
            }
            results.push({ table: tableName, rowsRestored: totalInserted, status: 'ok' });
          } catch (tableError: any) {
            results.push({
              table: tableName,
              rowsRestored: 0,
              status: 'error',
              error: tableError?.message?.slice(0, 200) || 'Lỗi không xác định',
            });
          }
        }
      } else {
        // === RESTORE TỪ FILE SQL DUMP ===
        // Tách các câu lệnh SQL theo dấu chấm phẩy ở cuối dòng
        const statements = fileContent
          .split(/;\s*[\r\n]+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 0 && !s.startsWith('--') && !s.startsWith('/*'));

        let executedCount = 0;
        let erroredCount = 0;

        for (const stmt of statements) {
          try {
            await db.execute(sql.raw(stmt));
            executedCount++;
          } catch (stmtErr: any) {
            erroredCount++;
          }
        }

        results.push({
          table: 'SQL Script Batch',
          rowsRestored: executedCount,
          status: erroredCount === 0 ? 'ok' : 'error',
          error: erroredCount > 0 ? `${erroredCount} câu lệnh bị bỏ qua hoặc lỗi` : undefined,
        });
      }
    } finally {
      await db.execute(sql`SET FOREIGN_KEY_CHECKS = 1`);
    }

    const successCount = results.filter((r) => r.status === 'ok').length;
    const errorCount = results.filter((r) => r.status === 'error').length;
    const totalRows = results.reduce((s, r) => s + r.rowsRestored, 0);

    await logAdminAction(
      admin.userId,
      'RESTORE_DB_BACKUP',
      'system',
      file.name,
      null,
      {
        fileName: file.name,
        tablesRestored: successCount,
        tablesErrored: errorCount,
        totalRowsRestored: totalRows,
        performedBy: adminRow.fullName || `Admin #${admin.userId}`,
      },
      req
    );

    return ResponseWrapper.success(
      {
        results,
        successCount,
        errorCount,
        totalRowsRestored: totalRows,
        tablesProcessed: results.length,
      },
      `Khôi phục CSDL hoàn tất: ${successCount}/${results.length} ${isJsonFile ? 'bảng' : 'phần'} thành công, ${totalRows.toLocaleString()} ${isJsonFile ? 'dòng' : 'câu lệnh'} đã được thực thi`
    );
  } catch (error: any) {
    console.error('Backup RESTORE Error:', error);
    return ResponseWrapper.serverError('Lỗi server khi khôi phục CSDL', error);
  }
}
