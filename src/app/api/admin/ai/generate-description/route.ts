import { NextRequest } from 'next/server';
import { generateProductDescription } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { stripHtmlTags } from '@/lib/security/sanitize';

async function generateDescriptionHandler(request: NextRequest) {
  try {
    const admin = await requirePermission('write:products');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền tạo mô tả sản phẩm');

    const body = await request.json();
    const { productName, category, keywords } = body;
    const cleanProductName = typeof productName === 'string' ? stripHtmlTags(productName) : '';
    const cleanCategory = typeof category === 'string' ? stripHtmlTags(category) : '';
    const cleanKeywords = Array.isArray(keywords)
      ? keywords
          .filter((keyword) => typeof keyword === 'string')
          .map((keyword) => stripHtmlTags(keyword).trim())
          .filter(Boolean)
      : typeof keywords === 'string'
        ? keywords
            .split(',')
            .map((keyword) => stripHtmlTags(keyword).trim())
            .filter(Boolean)
        : [];

    if (!cleanProductName) {
      return ResponseWrapper.error('Tên sản phẩm là bắt buộc để tạo mô tả', 400);
    }
    if (
      cleanProductName.length > 200 ||
      cleanCategory.length > 120 ||
      cleanKeywords.join(',').length > 500
    ) {
      return ResponseWrapper.error('Dữ liệu tạo mô tả quá dài', 400);
    }

    const description = await generateProductDescription(
      cleanProductName,
      cleanCategory,
      cleanKeywords
    );

    return ResponseWrapper.success({ description });
  } catch (error: any) {
    console.error('AI API Error:', error);
    return ResponseWrapper.serverError('Không thể kết nối với AI Gemini. Vui lòng thử lại sau.');
  }
}

export const POST = withRateLimit(generateDescriptionHandler, {
  tag: 'admin_ai_generate_description',
  limit: 20,
  windowMs: 60 * 60 * 1000,
});
