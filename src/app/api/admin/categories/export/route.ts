import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { categories as categoriesTable } from '@/lib/db/schema';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { desc } from 'drizzle-orm';

/**
 * API Xuất danh sách Danh mục (Categories) ra file CSV.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:categories');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xuất danh mục');
    }

    const categoriesList = await db
      .select()
      .from(categoriesTable)
      .orderBy(desc(categoriesTable.position));

    const headers = ['ID', 'Tên danh mục', 'Slug', 'Mô tả', 'URL Hình ảnh', 'Vị trí', 'Trạng thái'];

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
      ...categoriesList.map((cat) =>
        [
          cat.id,
          sanitizeCSV(cat.name),
          sanitizeCSV(cat.slug),
          sanitizeCSV(cat.description),
          sanitizeCSV(cat.imageUrl),
          cat.position,
          cat.isActive ? '"Active"' : '"Inactive"',
        ].join(',')
      ),
    ];

    const csvContent = '\ufeff' + csvRows.join('\n'); // Add BOM for UTF-8 Excel support

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="categories_export.csv"',
      },
    });
  } catch (error) {
    console.error('Categories Export Error:', error);
    return ResponseWrapper.serverError('Lỗi server khi xuất dữ liệu', error);
  }
}
