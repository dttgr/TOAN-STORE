import { NextRequest, NextResponse } from 'next/server';
import { getWishlistItemsWithPriceDrop } from '@/lib/db/repositories/wishlist';
import { sendWishlistSaleEmail } from '@/lib/mail/email-templates';
import { ResponseWrapper } from '@/lib/api/api-response';

/**
 * GET /api/cron/wishlist-alerts
 * Lấy tất cả các sản phẩm có trong Wishlist mà giá hiện tại rẻ hơn giá lúc thêm vào.
 * Gửi email thông báo cho User.
 *
 * Lưu ý: Nên setup endpoint này được gọi tự động mỗi ngày (ví dụ 8h sáng)
 * bằng Vercel Cron Jobs hoặc tương đương.
 */
export async function GET(request: NextRequest) {
  try {
    // 1. Security: ALWAYS require CRON_SECRET — reject if not configured
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return ResponseWrapper.unauthorized('Invalid authorization or server environment');
    }

    // 2. Fetch data (Chỉ lấy các sản phẩm đang có giá < giá lúc thêm vào và đang active)
    const items = await getWishlistItemsWithPriceDrop();

    if (!items || items.length === 0) {
      return ResponseWrapper.success({ count: 0 }, 'No price drops found today');
    }

    // 3. Xử lý gửi email (Nhóm theo User để tránh spam nếu 1 user có nhiều sp giảm)
    // Để đơn giản trước mắt, chúng ta có thể gửi riêng từng email, hoặc gộp lại.
    // Vì template sendWishlistSaleEmail chỉ nhận 1 sản phẩm, ta sẽ gửi riêng (hoặc bạn có thể nâng cấp template).

    // Lưu ý: Trong môi trường production, hãy sử dụng Queue (với BullMQ hoặc Upstash) thay vì loop trực tiếp await.
    // Ở đây ta dùng Promise.allSettled để tránh 1 email lỗi làm hỏng toàn bộ cron.

    let sentCount = 0;
    const emailPromises = items.map(async (item) => {
      if (item.email) {
        await sendWishlistSaleEmail(
          item.email,
          item.first_name || 'Bạn',
          item.product_name,
          parseFloat(item.price_when_added),
          parseFloat(item.current_price),
          item.product_id
        );
        sentCount++;
      }
    });

    await Promise.allSettled(emailPromises);

    const result = {
      processed: items.length,
      emailsSent: sentCount,
    };

    return ResponseWrapper.success(result, 'Price drop alerts processed successfully');
  } catch (error) {
    console.error('Error processing wishlist alerts cron:', error);
    return ResponseWrapper.serverError('Internal Server Error', error);
  }
}
