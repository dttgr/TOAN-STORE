import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { faqs as faqsTable } from '@/lib/db/schema';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { asc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:faqs');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xuất FAQ');

    const faqs = await db.select().from(faqsTable).orderBy(asc(faqsTable.position));

    const headers = ['Câu hỏi', 'Câu trả lời', 'ID Danh mục', 'Vị trí', 'Trạng thái'];

    const sanitizeCSV = (value: string | null | undefined) => {
      if (!value) return '""';
      const str = String(value);
      if (/^[=+\-@\t\r]/.test(str)) {
        return `"\t${str.replace(/"/g, '""')}"`;
      }
      return `"${str.replace(/"/g, '""')}"`;
    };

    const csvRows = [
      headers.join(','),
      ...faqs.map((f) =>
        [
          sanitizeCSV(f.question),
          sanitizeCSV(f.answer),
          f.categoryId,
          f.position,
          f.isActive ? '"Active"' : '"Inactive"',
        ].join(',')
      ),
    ];

    const csvContent = '\ufeff' + csvRows.join('\n');

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="faqs_export.csv"',
      },
    });
  } catch (error) {
    console.error('FAQs Export Error:', error);
    return ResponseWrapper.serverError('Lỗi server khi xuất dữ liệu', error);
  }
}
