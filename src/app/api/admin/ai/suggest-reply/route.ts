import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { productReviews, products, users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { generateReviewReply } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { stripHtmlTags } from '@/lib/security/sanitize';
import { z } from 'zod';

const suggestReplySchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(1).max(2000),
  reviewId: z.number().int().positive().optional(), // Nếu có reviewId, tự động lấy context
});

async function suggestReplyHandler(request: NextRequest) {
  try {
    // 1. Phân quyền: Cần quyền write:reviews tương đương quyền phản hồi đánh giá
    const admin = await requirePermission('write:reviews');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền sử dụng tính năng gợi ý phản hồi');
    }

    // 2. Validate body
    const body = await request.json();
    const result = suggestReplySchema.safeParse(body);

    if (!result.success) {
      return ResponseWrapper.error('Dữ liệu yêu cầu không hợp lệ', 400);
    }

    const { rating, comment, reviewId } = result.data;

    // 3. Làm sạch input
    const cleanComment = stripHtmlTags(comment).trim();

    // 4. Lấy context bổ sung (tên sản phẩm và tên khách hàng) nếu có reviewId
    let productName = '';
    let customerName = '';

    if (reviewId) {
      try {
        const reviewInfo = await db
          .select({
            productName: products.name,
            userId: productReviews.userId,
          })
          .from(productReviews)
          .leftJoin(products, eq(productReviews.productId, products.id))
          .where(eq(productReviews.id, reviewId))
          .limit(1);

        if (reviewInfo[0]) {
          productName = reviewInfo[0].productName || '';
          // Lấy tên khách hàng nếu có userId
          if (reviewInfo[0].userId) {
            const userInfo = await db
              .select({ firstName: users.firstName, lastName: users.lastName })
              .from(users)
              .where(eq(users.id, reviewInfo[0].userId))
              .limit(1);
            if (userInfo[0]) {
              customerName = [userInfo[0].firstName, userInfo[0].lastName]
                .filter(Boolean)
                .join(' ');
            }
          }
        }
      } catch {
        // Không block nếu lỗi khi lấy context
      }
    }

    // 5. Sinh nội dung bằng AI với context phong phú hơn
    const suggestedReply = await generateReviewReply(
      rating,
      cleanComment,
      productName,
      customerName
    );

    return ResponseWrapper.success({ suggestedReply, productName, customerName });
  } catch (error: any) {
    console.error('[API_ADMIN_AI_SUGGEST_REPLY] Error:', error);
    return ResponseWrapper.serverError('Không thể kết nối với AI Gemini. Vui lòng thử lại sau.');
  }
}

// Rate limit: Tối đa 50 yêu cầu mỗi giờ
export const POST = withRateLimit(suggestReplyHandler, {
  tag: 'admin_ai_suggest_reply',
  limit: 50,
  windowMs: 60 * 60 * 1000,
});
