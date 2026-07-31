import { NextRequest } from 'next/server';
import { recommendSizeAndStyle } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { z } from 'zod';

// Zod schema validation để tránh dữ liệu không hợp lệ truyền vào AI
const sizeRecommendSchema = z.object({
  height: z
    .number({ message: 'Chiều cao là bắt buộc và phải là số' })
    .min(100, 'Chiều cao tối thiểu 100cm')
    .max(250, 'Chiều cao tối đa 250cm'),
  weight: z
    .number({ message: 'Cân nặng là bắt buộc và phải là số' })
    .min(20, 'Cân nặng tối thiểu 20kg')
    .max(300, 'Cân nặng tối đa 300kg'),
  bodyType: z.string().max(50).optional().default('cân đối'),
  gender: z.enum(['Nam', 'Nữ', 'male', 'female', 'Male', 'Female']).optional().default('Nam'),
  productName: z.string().min(1, 'Tên sản phẩm là bắt buộc').max(200),
  category: z.string().max(100).optional().default('Thời trang'),
  language: z.enum(['vi', 'en']).optional().default('vi'),
});

async function sizeRecommendHandler(request: NextRequest) {
  try {
    const rawBody = await request.json();
    const parsed = sizeRecommendSchema.safeParse(rawBody);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0];
      return ResponseWrapper.error(firstError?.message || 'Dữ liệu không hợp lệ', 400);
    }

    const { height, weight, bodyType, gender, productName, category, language } = parsed.data;

    const result = await recommendSizeAndStyle(
      height,
      weight,
      bodyType,
      gender,
      productName,
      category,
      language
    );

    return ResponseWrapper.success(result);
  } catch (error) {
    console.error('Lỗi API AI tư vấn size:', error);
    return ResponseWrapper.serverError('Không thể lấy tư vấn lúc này');
  }
}

export const POST = withRateLimit(sizeRecommendHandler, {
  tag: 'ai-size-recommend',
  limit: 20,
  windowMs: 60 * 1000,
});
