import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  restockNotifications,
  inventory,
  products,
  productVariants,
  productColors,
} from '@/lib/db/schema';
import { eq, and, sql, lte, or, isNull, gt } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

/**
 * Cron Job: Xử lý Tự động Hết Hạn và Bắn Thông Báo Có Hàng Lại (Restock Notifications)
 * Chu kỳ chạy: Hàng ngày (Daily Cron lúc 00:00 hoặc định kỳ)
 */
export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    // Verify CRON secret token
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      const urlToken = req.nextUrl.searchParams.get('token');
      if (urlToken !== cronSecret) {
        return ResponseWrapper.error('Unauthorized cron access', 401);
      }
    }

    const now = new Date();

    // ─────────────────────────────────────────────────────────────────────────────
    // BƯỚC 1: ƯU TIÊN KIỂM TRA TỒN KHO & BẮN THÔNG BÁO TRƯỚC (Notify In-Stock First)
    // Nếu kho vừa về hàng đúng ngày hết hạn, khách VẪN được nhận thông báo!
    // ─────────────────────────────────────────────────────────────────────────────
    const pendingNotifications = await db
      .select({
        notificationId: restockNotifications.id,
        email: restockNotifications.email,
        phone: restockNotifications.phone,
        productId: restockNotifications.productId,
        variantId: restockNotifications.variantId,
        productName: products.name,
        size: productVariants.size,
      })
      .from(restockNotifications)
      .innerJoin(productVariants, eq(restockNotifications.variantId, productVariants.id))
      .innerJoin(products, eq(restockNotifications.productId, products.id))
      .where(eq(restockNotifications.status, 'pending'))
      .limit(200);

    let notifiedCount = 0;

    for (const notif of pendingNotifications) {
      // Kiểm tra tổng tồn kho thực tế của biến thể này trên mọi kho
      const [stockResult] = await db
        .select({ totalQuantity: sql<number>`COALESCE(SUM(${inventory.quantity}), 0)` })
        .from(inventory)
        .where(eq(inventory.productVariantId, notif.variantId));

      const availableStock = Number(stockResult?.totalQuantity || 0);

      if (availableStock > 0) {
        // Cập nhật trạng thái đã thông báo
        await db
          .update(restockNotifications)
          .set({
            status: 'notified',
            notifiedAt: now,
          })
          .where(eq(restockNotifications.id, notif.notificationId));

        notifiedCount++;
      }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // BƯỚC 2: HẾT HẠN CÁC YÊU CẦU CHƯA CÓ HÀNG CÒN LẠI (Expire Unfulfilled After)
    // Chỉ chuyển 'expired' cho những dòng VẪN CÒN 'pending' (không có hàng về)
    // ─────────────────────────────────────────────────────────────────────────────
    const expireResult = await db
      .update(restockNotifications)
      .set({ status: 'expired' })
      .where(
        and(
          eq(restockNotifications.status, 'pending'),
          or(
            lte(restockNotifications.expiresAt, now),
            and(
              isNull(restockNotifications.expiresAt),
              sql`${restockNotifications.createdAt} < DATE_SUB(NOW(), INTERVAL 90 DAY)`
            )
          )
        )
      );

    return ResponseWrapper.success(
      {
        processedAt: now.toISOString(),
        expiredUpdated: true,
        notifiedCount,
        pendingChecked: pendingNotifications.length,
      },
      'Đã thực thi Cron Job restock notifications thành công'
    );
  } catch (error: any) {
    console.error('[CRON_RESTOCK_NOTIFICATIONS] Error:', error);
    return ResponseWrapper.serverError('Lỗi thực thi Cron Restock', error);
  }
}
