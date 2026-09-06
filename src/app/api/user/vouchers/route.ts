import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { vouchers as vouchersTable } from '@/lib/db/schema';
import { eq, and, isNull, desc, or, lte, gt, sql } from 'drizzle-orm';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

/**
 * API Lấy danh sách mã giảm giá cá nhân của người dùng.
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAuth();
    if (!auth) {
      return ResponseWrapper.unauthorized();
    }

    const userId = Number(auth.userId);

    const vouchers = await db
      .select({
        id: vouchersTable.id,
        code: vouchersTable.code,
        value: vouchersTable.value,
        discountType: vouchersTable.discountType,
        description: vouchersTable.description,
        minOrderValue: vouchersTable.minOrderValue,
        validUntil: vouchersTable.validUntil,
        status: vouchersTable.status,
      })
      .from(vouchersTable)
      .where(
        and(
          eq(vouchersTable.recipientUserId, userId),
          eq(vouchersTable.status, 'active'),
          sql`(${vouchersTable.validFrom} IS NULL OR ${vouchersTable.validFrom} <= NOW())`,
          sql`(${vouchersTable.validUntil} IS NULL OR ${vouchersTable.validUntil} > NOW())`,
          isNull(vouchersTable.deletedAt)
        )
      )
      .orderBy(desc(vouchersTable.createdAt));

    return ResponseWrapper.success(vouchers);
  } catch (error) {
    console.error('Error fetching user vouchers:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}
