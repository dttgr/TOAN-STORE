import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { productReviews } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { summarizeReviews } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';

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

    // 2. Lấy tất cả các review đã được duyệt của sản phẩm đó
    const reviews = await db
      .select({
        comment: productReviews.comment,
      })
      .from(productReviews)
      .where(and(eq(productReviews.productId, productId), eq(productReviews.status, 'approved')));

    if (reviews.length === 0) {
      return ResponseWrapper.success({
        summary: 'Sản phẩm này hiện chưa có đánh giá nào được duyệt để tóm tắt.',
      });
    }

    // 3. Gom các comment lại và gọi Gemini AI
    const commentsList = reviews
      .map((r) => r.comment)
      .filter((comment): comment is string => typeof comment === 'string');
    const summary = await summarizeReviews(commentsList);

    return ResponseWrapper.success({ summary });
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
