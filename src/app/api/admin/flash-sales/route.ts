import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { flashSales as flashSalesTable } from '@/lib/db/schema';
import { eq, isNull, desc, and, lt, gt } from 'drizzle-orm';
import { invalidateCache } from '@/lib/redis/cache';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { parseVietnamDateTime } from '@/lib/utils/date-utils';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const createFlashSaleSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional().nullable(),
  start_time: z.string().optional(),
  startTime: z.string().optional(),
  end_time: z.string().optional(),
  endTime: z.string().optional(),
  is_active: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

/**
 * API Quản lý chương trình Flash Sale (Admin).
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:flash_sales');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem flash sale');
    }

    const flashSalesData = await db
      .select({
        id: flashSalesTable.id,
        name: flashSalesTable.name,
        description: flashSalesTable.description,
        start_time: flashSalesTable.startTime,
        end_time: flashSalesTable.endTime,
        is_active: flashSalesTable.isActive,
        created_at: flashSalesTable.createdAt,
        updated_at: flashSalesTable.updatedAt,
      })
      .from(flashSalesTable)
      .where(isNull(flashSalesTable.deletedAt))
      .orderBy(desc(flashSalesTable.createdAt));

    return ResponseWrapper.success(flashSalesData);
  } catch (error) {
    console.error('List flash sales error:', error);
    return ResponseWrapper.serverError('Lỗi server khi tải danh sách Flash Sale', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:flash_sales');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền tạo flash sale');
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return ResponseWrapper.error('Dữ liệu request không hợp lệ', 400);
    }

    const parsed = createFlashSaleSchema.safeParse(rawBody);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
      return ResponseWrapper.error(`Dữ liệu không hợp lệ: ${errors}`, 400);
    }

    const body = parsed.data;
    const { name, description } = body;
    const finalStart = body.start_time || body.startTime;
    const finalEnd = body.end_time || body.endTime;
    const finalIsActive = body.is_active !== undefined ? body.is_active : body.isActive;

    if (!finalStart || !finalEnd) {
      return ResponseWrapper.error('Thiếu các trường bắt buộc (name, startTime, endTime)', 400);
    }

    const startDate = parseVietnamDateTime(finalStart) || new Date();
    const endDate = parseVietnamDateTime(finalEnd) || new Date();

    if (startDate >= endDate) {
      return ResponseWrapper.error('Thời gian kết thúc phải sau thời gian bắt đầu', 400);
    }

    // Guard: Kiểm tra không có flash sale nào khác đang trùng thời gian
    const [overlap] = await db
      .select({ id: flashSalesTable.id, name: flashSalesTable.name })
      .from(flashSalesTable)
      .where(
        and(
          isNull(flashSalesTable.deletedAt),
          eq(flashSalesTable.isActive, 1),
          lt(flashSalesTable.startTime, endDate),
          gt(flashSalesTable.endTime, startDate)
        )
      )
      .limit(1);

    if (overlap) {
      return ResponseWrapper.error(
        `Thời gian Flash Sale bị trùng với chương trình đang chạy: "${overlap.name}" (ID: ${overlap.id}). Vui lòng điều chỉnh thời gian.`,
        409
      );
    }

    const [result] = await db.insert(flashSalesTable).values({
      name,
      description: description || null,
      startTime: startDate,
      endTime: endDate,
      isActive: finalIsActive !== undefined ? (finalIsActive ? 1 : 0) : 1,
    });

    const insertId = (result as any).insertId;

    // Log audit
    await logAdminAction(
      admin.userId,
      'CREATE_FLASH_SALE',
      'flash_sales',
      insertId,
      null,
      { name },
      request
    );

    // Invalidate active flash sale cache
    await invalidateCache('flash-sale:active');

    const responseData = { id: insertId };

    return ResponseWrapper.success(responseData, 'Đã tạo chương trình Flash Sale thành công');
  } catch (error) {
    console.error('Create flash sale error:', error);
    return ResponseWrapper.serverError('Lỗi server khi tạo Flash Sale', error);
  }
}
