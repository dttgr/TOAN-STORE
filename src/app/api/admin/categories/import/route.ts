import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { db } from '@/lib/db/drizzle';
import { categories as categoriesTable } from '@/lib/db/schema';
import ExcelJS from 'exceljs';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_ROWS = 500;

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:categories');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền nhập danh mục');
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return ResponseWrapper.error('Chưa chọn file để nhập', 400);
    }

    if (file.size > MAX_FILE_SIZE) {
      return ResponseWrapper.error(`File quá lớn. Tối đa ${MAX_FILE_SIZE / 1024 / 1024}MB`, 400);
    }

    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls') && !fileName.endsWith('.csv')) {
      return ResponseWrapper.error('Chỉ hỗ trợ file định dạng .xlsx, .xls, .csv', 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();

    if (fileName.endsWith('.csv')) {
      const buffer = Buffer.from(arrayBuffer);
      await workbook.csv.read(buffer as any); // Read CSV
    } else {
      await workbook.xlsx.load(arrayBuffer);
    }

    const worksheet = workbook.getWorksheet(1);

    if (!worksheet) {
      return ResponseWrapper.error('File không có dữ liệu hợp lệ', 400);
    }
    const rows: any[] = [];

    worksheet.eachRow((row: ExcelJS.Row, rowNumber: number) => {
      if (rowNumber === 1) return; // Skip header
      const rowData: any = {};
      row.eachCell((cell: ExcelJS.Cell, colNumber: number) => {
        const header = (worksheet.getCell(1, colNumber).value?.toString() || '')
          .toLowerCase()
          .replace(/\s+/g, '_');
        rowData[header] = cell.value;
      });
      rows.push(rowData);
    });

    if (rows.length === 0) {
      return ResponseWrapper.error('File không có dữ liệu để nhập', 400);
    }

    if (rows.length > MAX_ROWS) {
      return ResponseWrapper.error(`Tối đa ${MAX_ROWS} danh mục/lần.`, 400);
    }

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;

      try {
        const name = row['tên_danh_mục']?.toString()?.trim() || row['name']?.toString()?.trim();
        if (!name) {
          errors.push(`Dòng ${rowNum}: Thiếu tên danh mục`);
          skipped++;
          continue;
        }

        const slug =
          row['slug']?.toString()?.trim() ||
          name
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') + `-${Date.now()}-${i}`;

        await db.insert(categoriesTable).values({
          name,
          slug,
          description:
            row['mô_tả']?.toString()?.trim() || row['description']?.toString()?.trim() || null,
          imageUrl:
            row['url_hình_ảnh']?.toString()?.trim() || row['imageurl']?.toString()?.trim() || null,
          position: parseInt(row['vị_trí'] || row['position'] || '0'),
          isActive: row['trạng_thái']?.toString().toLowerCase().includes('active') ? 1 : 0,
        });

        imported++;
      } catch (err: any) {
        if (err.code === 'ER_DUP_ENTRY') {
          errors.push(`Dòng ${rowNum}: Trùng slug`);
        } else {
          errors.push(`Dòng ${rowNum}: ${err.message}`);
        }
        skipped++;
      }
    }

    await logAdminAction(
      admin.userId,
      'IMPORT_CATEGORIES',
      'categories',
      0,
      null,
      { imported, skipped, total: rows.length, fileName: file.name },
      request as any
    );

    return ResponseWrapper.success(
      { imported, skipped, total: rows.length, errors: errors.slice(0, 20) },
      `Import hoàn tất: ${imported} thành công, ${skipped} bỏ qua`
    );
  } catch (error) {
    console.error('[Import] Lỗi khi nhập danh mục:', error);
    return ResponseWrapper.serverError('Lỗi server khi nhập dữ liệu danh mục', error);
  }
}
