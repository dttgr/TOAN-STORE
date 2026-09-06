import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const EXPORTS_DIR = path.join(process.cwd(), 'private_exports');

export async function GET(req: NextRequest) {
  try {
    const admin = await requirePermission('read:settings');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền tải file xuất dữ liệu');
    }

    const { searchParams } = new URL(req.url);
    const fileName = searchParams.get('file');

    if (!fileName || typeof fileName !== 'string') {
      return ResponseWrapper.badRequest('Tên file không hợp lệ');
    }

    // Path traversal protection: ensure only basename is used
    const safeFileName = path.basename(fileName);
    if (
      safeFileName !== fileName ||
      safeFileName.includes('..') ||
      safeFileName.includes('/') ||
      safeFileName.includes('\\')
    ) {
      return ResponseWrapper.badRequest('Yêu cầu không hợp lệ');
    }

    const filePath = path.join(EXPORTS_DIR, safeFileName);
    if (!fs.existsSync(filePath)) {
      return ResponseWrapper.notFound('File không tồn tại hoặc đã hết hạn lưu trữ');
    }

    const fileBuffer = fs.readFileSync(filePath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${safeFileName}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi tải file', error);
  }
}
