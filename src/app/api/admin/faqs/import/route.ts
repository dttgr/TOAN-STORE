import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { db } from '@/lib/db/drizzle';
import { faqs as faqsTable } from '@/lib/db/schema';
import ExcelJS from 'exceljs';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { sanitizeRichContent } from '@/lib/security/sanitize';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_ROWS = 500;

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:faqs');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền nhập FAQ');

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) return ResponseWrapper.error('Chưa chọn file để nhập', 400);
    if (file.size > MAX_FILE_SIZE) return ResponseWrapper.error(`File quá lớn`, 400);

    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls') && !fileName.endsWith('.csv')) {
      return ResponseWrapper.error('Chỉ hỗ trợ .xlsx, .xls, .csv', 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();

    if (fileName.endsWith('.csv')) {
      await workbook.csv.read(Buffer.from(arrayBuffer) as any);
    } else {
      await workbook.xlsx.load(arrayBuffer);
    }

    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) return ResponseWrapper.error('File không có dữ liệu', 400);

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

    if (rows.length === 0) return ResponseWrapper.error('File rỗng', 400);
    if (rows.length > MAX_ROWS) return ResponseWrapper.error(`Tối đa ${MAX_ROWS} dòng`, 400);

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;

      try {
        const question = row['câu_hỏi']?.toString()?.trim() || row['question']?.toString()?.trim();
        const answerRaw =
          row['câu_trả_lời']?.toString()?.trim() || row['answer']?.toString()?.trim();

        if (!question || !answerRaw) {
          errors.push(`Dòng ${rowNum}: Thiếu câu hỏi hoặc câu trả lời`);
          skipped++;
          continue;
        }

        const answer = sanitizeRichContent(answerRaw);

        await db.insert(faqsTable).values({
          question,
          answer,
          categoryId: parseInt(row['id_danh_mục'] || row['category_id'] || '1'),
          position: parseInt(row['vị_trí'] || row['position'] || '0'),
          isActive: row['trạng_thái']?.toString().toLowerCase().includes('active') ? 1 : 0,
        });

        imported++;
      } catch (err: any) {
        errors.push(`Dòng ${rowNum}: ${err.message}`);
        skipped++;
      }
    }

    await logAdminAction(
      admin.userId,
      'IMPORT_FAQS',
      'faqs',
      0,
      null,
      { imported, skipped, fileName: file.name },
      request as any
    );

    return ResponseWrapper.success(
      { imported, skipped, errors: errors.slice(0, 20) },
      `Import hoàn tất`
    );
  } catch (error) {
    console.error('Import Error:', error);
    return ResponseWrapper.serverError('Lỗi server', error);
  }
}
