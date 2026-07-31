import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { productReviews, products } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { summarizeReviews } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';

// Giới hạn số lượng review gửi vào AI để tránh cạn token
const MAX_REVIEWS_FOR_AI = 80;

async function summarizeReviewsHandler(request: NextRequest) {
  try {
    // 1. Phân quyền: Cần quyền xem đánh giá read:reviews
    const admin = await requirePermission('read:reviews');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem tóm tắt đánh giá');
    }

    const { searchParams } = new URL(request.url);
    const productIdStr = searchParams.get('productId');

    if (!productIdStr) {
      return ResponseWrapper.error('Thiếu mã sản phẩm (productId)', 400);
    }

    const productId = Number(productIdStr);

    // 2. Lấy tên sản phẩm để đưa vào context cho AI
    const productInfo = await db
      .select({ name: products.name })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    const productName = productInfo[0]?.name || 'sản phẩm';

    // 3. Lấy tối đa MAX_REVIEWS_FOR_AI review đã được duyệt (có cả rating)
    const reviews = await db
      .select({
        comment: productReviews.comment,
        rating: productReviews.rating,
      })
      .from(productReviews)
      .where(and(eq(productReviews.productId, productId), eq(productReviews.status, 'approved')))
      .limit(MAX_REVIEWS_FOR_AI);

    if (reviews.length === 0) {
      return ResponseWrapper.success({
        summary: null,
        pros: [],
        cons: [],
        totalReviews: 0,
        averageRating: null,
        message: 'Sản phẩm này hiện chưa có đánh giá nào được duyệt để tóm tắt.',
      });
    }

    // 4. Tính điểm trung bình
    const validRatings = reviews
      .filter((r) => typeof r.rating === 'number')
      .map((r) => r.rating as number);
    const averageRating =
      validRatings.length > 0
        ? Math.round((validRatings.reduce((a, b) => a + b, 0) / validRatings.length) * 10) / 10
        : null;

    // 5. Gom review có cả rating để AI có thêm trọng số phân tích
    const reviewsWithRating = reviews
      .filter((r): r is { comment: string; rating: number } => typeof r.comment === 'string')
      .map((r) => ({ comment: r.comment, rating: r.rating ?? 0 }));

    // 6. Gọi Gemini AI với context phong phú hơn
    const result = await summarizeReviews(reviewsWithRating, productName);

    return ResponseWrapper.success({
      ...result,
      totalReviews: reviews.length,
      averageRating,
      isTruncated: reviews.length >= MAX_REVIEWS_FOR_AI,
    });
  } catch (error: any) {
    console.error('[API_ADMIN_AI_SUMMARIZE_REVIEWS] Error:', error);
    return ResponseWrapper.serverError('Không thể kết nối với AI Gemini. Vui lòng thử lại sau.');
  }
}

// Rate limit: Tối đa 30 yêu cầu mỗi giờ
export const GET = withRateLimit(summarizeReviewsHandler, {
  tag: 'admin_ai_summarize_reviews',
  limit: 30,
  windowMs: 60 * 60 * 1000,
});
