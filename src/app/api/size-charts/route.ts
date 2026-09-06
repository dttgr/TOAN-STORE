import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { sizeCharts } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { eq, desc } from 'drizzle-orm';
import { ensureSizeChartsTableAndSeed } from '@/lib/db/repositories/sizeCharts';

export const dynamic = 'force-dynamic';

/**
 * Public Size Charts API for Storefront Size Guide
 * Truy vấn dữ liệu thực tế 100% từ bảng CSDL MySQL size_charts
 */
export async function GET(req: NextRequest) {
  try {
    await ensureSizeChartsTableAndSeed();

    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');

    if (category) {
      const list = await db
        .select()
        .from(sizeCharts)
        .where(eq(sizeCharts.category, category))
        .orderBy(desc(sizeCharts.createdAt));
      return ResponseWrapper.success(list);
    }

    const list = await db.select().from(sizeCharts).orderBy(desc(sizeCharts.createdAt));
    return ResponseWrapper.success(list);
  } catch (error: any) {
    console.error('[SIZE_CHARTS_GET] Error:', error);
    return ResponseWrapper.serverError('Lỗi tải danh sách bảng size', error);
  }
}
