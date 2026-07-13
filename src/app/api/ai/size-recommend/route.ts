import { NextRequest } from 'next/server';
import { recommendSizeAndStyle } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

async function sizeRecommendHandler(request: NextRequest) {
  try {
    const body = await request.json();
    const { height, weight, bodyType, gender, productName, category, language } = body;

    if (!height || !weight || !productName) {
      return ResponseWrapper.error('Vui lòng cung cấp chiều cao, cân nặng và tên sản phẩm', 400);
    }

    const result = await recommendSizeAndStyle(
      Number(height),
      Number(weight),
      bodyType || 'cân đối',
      gender || 'Nam',
      productName,
      category || 'Thời trang',
      language || 'vi'
    );

    return ResponseWrapper.success(result);
  } catch (error) {
    console.error('Lỗi API AI tư vấn size:', error);
    return ResponseWrapper.serverError('Không thể lấy tư vấn lúc này', error);
  }
}

export const POST = withRateLimit(sizeRecommendHandler, {
  tag: 'ai-size-recommend',
  limit: 20,
  windowMs: 60 * 1000,
});
