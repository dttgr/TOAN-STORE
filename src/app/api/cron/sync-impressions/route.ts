import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { banners as bannersTable } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { redis } from '@/lib/redis/redis';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

/**
 * Cron Job: Đồng bộ lượt hiển thị banner từ Redis Cache về MySQL Database.
 * Bảo vệ bằng: Authorization Header Bearer token (CRON_SECRET).
 * Cơ chế:
 * 1. Đọc toàn bộ hash map 'banners:impressions' từ Redis.
 * 2. Thực hiện cập nhật cộng dồn (BULK UPDATE) trong CSDL bằng Transaction.
 * 3. Trừ bớt số lượng đã đồng bộ trong Redis bằng Pipeline để tránh mất mát dữ liệu đồng thời.
 */
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    // Security: Yêu cầu khóa bảo mật CRON_SECRET
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return ResponseWrapper.unauthorized('Unauthorized cron target access');
    }

    // 1. Lấy tất cả lượt xem tích lũy từ Redis
    const impressions = await redis.hgetall('banners:impressions');
    const keys = Object.keys(impressions);

    if (keys.length === 0) {
      return ResponseWrapper.success(
        { syncedCount: 0 },
        'Không có dữ liệu lượt hiển thị để đồng bộ.'
      );
    }

    const syncedItems: Array<{ id: number; count: number; idStr: string }> = [];

    for (const idStr of keys) {
      const id = parseInt(idStr);
      const count = parseInt(impressions[idStr]);
      if (!isNaN(id) && !isNaN(count) && count > 0) {
        syncedItems.push({ id, count, idStr });
      }
    }

    if (syncedItems.length === 0) {
      return ResponseWrapper.success({ syncedCount: 0 }, 'Không có dữ liệu hợp lệ để đồng bộ.');
    }

    // 2. Chạy Transaction cập nhật Database MySQL
    await db.transaction(async (tx) => {
      for (const item of syncedItems) {
        await tx
          .update(bannersTable)
          .set({ impressionCount: sql`${bannersTable.impressionCount} + ${item.count}` })
          .where(eq(bannersTable.id, item.id));
      }
    });

    // 3. Trừ số lượng đã đồng bộ trong Redis (Dùng pipeline để tối ưu mạng)
    // Decrement bằng giá trị âm. Nếu có request mới tăng click trong lúc DB đang ghi,
    // giá trị chênh lệch vẫn được giữ nguyên an toàn ở Redis cho lần đồng bộ sau.
    const pipeline = redis.pipeline();
    for (const item of syncedItems) {
      pipeline.hincrby('banners:impressions', item.idStr, -item.count);
    }
    await pipeline.exec();

    return ResponseWrapper.success(
      { syncedCount: syncedItems.length },
      `Đồng bộ thành công lượt hiển thị cho ${syncedItems.length} banner.`
    );
  } catch (error) {
    console.error('Lỗi đồng bộ lượt xem banner:', error);
    return ResponseWrapper.serverError('Lỗi hệ thống đồng bộ', error);
  }
}
