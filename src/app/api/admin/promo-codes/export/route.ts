import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { coupons as couponsTable } from '@/lib/db/schema';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { isNull, desc } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:vouchers');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xuất coupon');

    const coupons = await db
      .select()
      .from(couponsTable)
      .where(isNull(couponsTable.deletedAt))
      .orderBy(desc(couponsTable.createdAt));

    const headers = [
      'Mã',
      'Mô tả',
      'Loại giảm giá',
      'Giá trị giảm',
      'Đơn tối thiểu',
      'Giảm tối đa',
      'Bắt đầu',
      'Kết thúc',
      'Giới hạn sử dụng',
      'Giới hạn mỗi user',
      'Cấp độ áp dụng',
    ];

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
      ...coupons.map((c) =>
        [
          sanitizeCSV(c.code),
          sanitizeCSV(c.description),
          sanitizeCSV(c.discountType),
          sanitizeCSV(c.discountValue),
          sanitizeCSV(c.minOrderAmount),
          sanitizeCSV(c.maxDiscountAmount),
          sanitizeCSV(c.startsAt ? new Date(c.startsAt).toISOString() : ''),
          sanitizeCSV(c.endsAt ? new Date(c.endsAt).toISOString() : ''),
          c.usageLimit || '',
          c.usageLimitPerUser || '',
          sanitizeCSV(c.applicableTier),
        ].join(',')
      ),
    ];

    const csvContent = '\ufeff' + csvRows.join('\n');

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="promo_codes_export.csv"',
      },
    });
  } catch (error) {
    console.error('Coupons Export Error:', error);
    return ResponseWrapper.serverError('Lỗi server khi xuất dữ liệu', error);
  }
}
