import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { banners } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * POST - Track banner click.
 * API Ghi nhận lượt click vào Banner.
 * Dùng để đo lường hiệu quả (CTR) của các chiến dịch quảng cáo.
 * Hoạt động công khai (không yêu cầu đăng nhập) để tracking khách vãng lai.
 */
async function bannerClickHandler(request: NextRequest) {
  try {
    const body = await request.json();
    const { bannerId } = body;

    const id = Number(bannerId);
    if (!Number.isInteger(id) || id <= 0) {
      return ResponseWrapper.error('Thiếu ID banner', 400);
    }

    // Increment click count using Drizzle
    await db
      .update(banners)
      .set({ clickCount: sql`${banners.clickCount} + 1` })
      .where(eq(banners.id, id));

    return ResponseWrapper.success(null, 'Tracked click');
  } catch (error) {
    console.error('Error tracking banner click:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

export const POST = withRateLimit(bannerClickHandler, {
  tag: 'banner-click',
  limit: 120,
  windowMs: 60 * 1000,
});
