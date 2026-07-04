import { NextRequest } from 'next/server';
import { generateNewsletterContent } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { stripHtmlTags } from '@/lib/security/sanitize';
import { z } from 'zod';

const generateNewsletterSchema = z.object({
  topic: z.string().min(3).max(500),
  campaignType: z.string().min(2).max(100),
  tone: z.string().min(2).max(100),
  discountInfo: z.string().max(500).optional().nullable(),
});

async function generateNewsletterHandler(request: NextRequest) {
  try {
    // 1. Phân quyền: Yêu cầu quyền write:newsletter để sử dụng AI tạo bản tin
    const admin = await requirePermission('write:newsletter');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền sử dụng tính năng AI Marketing');
    }

    // 2. Đọc và validate body
    const body = await request.json();
    const result = generateNewsletterSchema.safeParse(body);

    if (!result.success) {
      return ResponseWrapper.error('Dữ liệu yêu cầu không hợp lệ', 400);
    }

    const { topic, campaignType, tone, discountInfo } = result.data;

    // 3. Làm sạch dữ liệu đầu vào để tránh Injection/XSS
    const cleanTopic = stripHtmlTags(topic).trim();
    const cleanCampaignType = stripHtmlTags(campaignType).trim();
    const cleanTone = stripHtmlTags(tone).trim();
    const cleanDiscountInfo = discountInfo ? stripHtmlTags(discountInfo).trim() : undefined;

    // 4. Gọi thư viện Gemini sinh nội dung
    const content = await generateNewsletterContent(
      cleanTopic,
      cleanCampaignType,
      cleanTone,
      cleanDiscountInfo
    );

    return ResponseWrapper.success(content);
  } catch (error: any) {
    console.error('[API_ADMIN_AI_NEWSLETTER] Error:', error);
    return ResponseWrapper.serverError('Không thể kết nối với AI Gemini. Vui lòng thử lại sau.');
  }
}

// Giới hạn tần suất gọi API từ một IP: Tối đa 20 yêu cầu mỗi giờ
export const POST = withRateLimit(generateNewsletterHandler, {
  tag: 'admin_ai_generate_newsletter',
  limit: 20,
  windowMs: 60 * 60 * 1000,
});
