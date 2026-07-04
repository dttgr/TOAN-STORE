import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { db } from '@/lib/db/drizzle';
import { coupons as couponsTable } from '@/lib/db/schema';
import ExcelJS from 'exceljs';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { invalidateCache } from '@/lib/redis/cache';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_ROWS = 500;

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:vouchers');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền nhập coupon');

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
        const code = row['mã']?.toString()?.trim() || row['code']?.toString()?.trim();
        if (!code) {
          errors.push(`Dòng ${rowNum}: Thiếu mã giảm giá`);
          skipped++;
          continue;
        }

        const discountType =
          row['loại_giảm_giá']?.toString()?.trim() ||
          row['discount_type']?.toString()?.trim() ||
          'percent';
        const discountValue =
          row['giá_trị_giảm']?.toString()?.trim() ||
          row['discount_value']?.toString()?.trim() ||
          '0';

        await db.insert(couponsTable).values({
          code: code.toUpperCase(),
          description:
            row['mô_tả']?.toString()?.trim() || row['description']?.toString()?.trim() || null,
          discountType: discountType.toLowerCase() === 'fixed' ? 'fixed' : 'percent',
          discountValue: discountValue,
          minOrderAmount: row['đơn_tối_thiểu']?.toString()?.trim() || null,
          maxDiscountAmount: row['giảm_tối_đa']?.toString()?.trim() || null,
          startsAt: row['bắt_đầu'] ? new Date(row['bắt_đầu']) : null,
          endsAt: row['kết_thúc'] ? new Date(row['kết_thúc']) : null,
          usageLimit: row['giới_hạn_sử_dụng'] ? parseInt(row['giới_hạn_sử_dụng']) : null,
          usageLimitPerUser: row['giới_hạn_mỗi_user'] ? parseInt(row['giới_hạn_mỗi_user']) : null,
          applicableTier: row['cấp_độ_áp_dụng']?.toString()?.trim() || 'bronze',
        });

        imported++;
      } catch (err: any) {
        if (err.code === 'ER_DUP_ENTRY') {
          errors.push(`Dòng ${rowNum}: Trùng mã giảm giá`);
        } else {
          errors.push(`Dòng ${rowNum}: ${err.message}`);
        }
        skipped++;
      }
    }

    await invalidateCache('promo-codes:available');
    await logAdminAction(
      admin.userId,
      'IMPORT_COUPONS',
      'coupons',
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
