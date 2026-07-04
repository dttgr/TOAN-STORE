import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { productReviews } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * API Cập nhật lượt "Hữu ích" (Helpful) cho một bài đánh giá.
 * Hỗ trợ các hành động tăng/giảm lượt thích mà không gây giá trị âm.
 */
async function helpfulReviewHandler(request: NextRequest) {
  try {
    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    const { reviewId, action } = body; // action: 'like' | 'unlike'

    const id = Number(reviewId);
    if (!Number.isInteger(id) || id <= 0) {
      return ResponseWrapper.error('Missing reviewId', 400);
    }

    if (action !== 'like' && action !== 'unlike') {
      return ResponseWrapper.error('Invalid action', 400);
    }

    const isUnlike = action === 'unlike';

    if (isUnlike) {
      await db
        .update(productReviews)
        .set({
          helpfulCount: sql`GREATEST(0, ${productReviews.helpfulCount} - 1)`,
        })
        .where(eq(productReviews.id, id));
    } else {
      await db
        .update(productReviews)
        .set({
          helpfulCount: sql`${productReviews.helpfulCount} + 1`,
        })
        .where(eq(productReviews.id, id));
    }

    return ResponseWrapper.success(null, `Successfully ${isUnlike ? 'unliked' : 'liked'} review`);
  } catch (error) {
    console.error('Error updating helpful count:', error);
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

export const POST = withRateLimit(helpfulReviewHandler, {
  tag: 'review-helpful',
  limit: 60,
  windowMs: 60 * 1000,
});
