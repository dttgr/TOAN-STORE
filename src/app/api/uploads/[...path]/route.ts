import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { existsSync } from 'fs';

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    const resolvedParams = await params;
    const filePathArr = resolvedParams.path || [];
    const relativePath = filePathArr.join('/');

    const uploadsBase = path.resolve(process.cwd(), 'public', 'uploads');
    const fullPath = path.resolve(uploadsBase, relativePath);

    // Chống tấn công Path Traversal / Lỗi đọc tệp tùy ý
    if (!fullPath.startsWith(uploadsBase)) {
      return new NextResponse('Forbidden: Invalid file path', { status: 403 });
    }

    if (!existsSync(fullPath)) {
      return new NextResponse('File Not Found', { status: 404 });
    }

    const fileBuffer = await fs.readFile(fullPath);
    const ext = path.extname(fullPath).toLowerCase();

    let contentType = 'application/octet-stream';
    if (ext === '.pdf') contentType = 'application/pdf';
    else if (ext === '.doc') contentType = 'application/msword';
    else if (ext === '.docx')
      contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    else if (ext === '.png') contentType = 'image/png';
    else if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${path.basename(fullPath)}"`,
      },
    });
  } catch (error) {
    console.error('Lỗi đọc file uploads:', error);
    return new NextResponse('Server Error', { status: 500 });
  }
}
