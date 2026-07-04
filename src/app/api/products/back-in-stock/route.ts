import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { backInStockSubscriptions } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

async function subscribeBackInStockHandler(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, productVariantId, size, email } = body;

    if (!productId || !email) {
      return ResponseWrapper.error('Vui lòng cung cấp sản phẩm và email nhận thông báo', 400);
    }

    const session = await verifyAuth();
    const userId = session?.userId ? Number(session.userId) : null;

    // Check existing subscription
    const existing = await db
      .select()
      .from(backInStockSubscriptions)
      .where(
        and(
          eq(backInStockSubscriptions.productId, Number(productId)),
          eq(backInStockSubscriptions.email, email.trim().toLowerCase()),
          eq(backInStockSubscriptions.status, 'pending')
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return ResponseWrapper.success(null, 'Bạn đã đăng ký nhận thông báo cho sản phẩm này rồi!');
    }

    await db.insert(backInStockSubscriptions).values({
      productId: Number(productId),
      productVariantId: productVariantId ? Number(productVariantId) : null,
      size: size || null,
      email: email.trim().toLowerCase(),
      userId,
      status: 'pending',
    });

    return ResponseWrapper.success(
      null,
      'Đăng ký thành công! Chúng tôi sẽ email cho bạn ngay khi có hàng.'
    );
  } catch (error) {
    console.error('Lỗi API Back-in-Stock:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

export const POST = withRateLimit(subscribeBackInStockHandler, {
  tag: 'back-in-stock-sub',
  limit: 10,
  windowMs: 60 * 1000,
});
