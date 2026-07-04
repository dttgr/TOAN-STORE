import { NextRequest } from 'next/server';
import { generateReviewReply } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { stripHtmlTags } from '@/lib/security/sanitize';
import { z } from 'zod';

const suggestReplySchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(1).max(2000),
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

    const { rating, comment } = result.data;

    // 3. Làm sạch input
    const cleanComment = stripHtmlTags(comment).trim();

    // 4. Sinh nội dung bằng AI
    const suggestedReply = await generateReviewReply(rating, cleanComment);

    return ResponseWrapper.success({ suggestedReply });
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
