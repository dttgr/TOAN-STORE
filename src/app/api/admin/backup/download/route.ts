import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { db } from '@/lib/db/drizzle';
import { sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';

import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const admin = await requirePermission('read:settings');
    if (!admin) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const rawFileName = searchParams.get('fileName') || 'toan_store_snapshot.sql';
    // Path traversal defense: chỉ lấy tên file đơn thuần
    const fileName = path.basename(rawFileName);

    // Log admin action for downloading backup
    await logAdminAction(
      admin.userId,
      'DOWNLOAD_DB_BACKUP',
      'system',
      fileName,
      null,
      { fileName },
      req
    ).catch(console.error);

    // Serve from private backups/ directory first, fallback to public/ for legacy files
    const backupPath = path.join(process.cwd(), 'backups', fileName);
    const publicPath = path.join(process.cwd(), 'public', fileName);
    const targetPath = fs.existsSync(backupPath)
      ? backupPath
      : fs.existsSync(publicPath)
        ? publicPath
        : null;

    if (targetPath) {
      const fileBuffer = fs.readFileSync(targetPath);
      return new NextResponse(fileBuffer, {
        headers: {
          'Content-Type': fileName.endsWith('.json') ? 'application/json' : 'application/sql',
          'Content-Disposition': `attachment; filename="${fileName}"`,
        },
      });
    }

    // Fallback: Generate real-time JSON dump if backup file is not found on disk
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

    const jsonString = JSON.stringify(fullDump, null, 2);

    return new NextResponse(jsonString, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${fileName.replace(/\.sql$/, '.json')}"`,
      },
    });
  } catch (error: any) {
    console.error('Backup Download Error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
