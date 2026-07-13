import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { products, productVariants } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { recommendShoeSize } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { stripHtmlTags } from '@/lib/security/sanitize';
import { z } from 'zod';

const recommendSizeSchema = z.object({
  footLength: z.number().min(10).max(40),
  footWidth: z.number().min(5).max(25),
  productId: z.number().int(),
  language: z.string().optional(),
});

async function recommendSizeHandler(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = recommendSizeSchema.safeParse(body);

    if (!validation.success) {
      return ResponseWrapper.error('Dữ liệu thông số chân không hợp lệ', 400);
    }

    const { footLength, footWidth, productId, language } = validation.data;

    // 1. Truy vấn tên sản phẩm
    const [product] = await db
      .select({ name: products.name })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!product) {
      return ResponseWrapper.notFound('Không tìm thấy sản phẩm');
    }

    // 2. Truy vấn danh sách size có sẵn của sản phẩm này
    const variants = await db
      .select({ size: productVariants.size })
      .from(productVariants)
      .where(eq(productVariants.productId, productId));

    let availableSizes = Array.from(
      new Set(variants.map((v) => v.size).filter(Boolean))
    ) as string[];

    if (availableSizes.length === 0) {
      // Fallback size phổ biến của Nike
      availableSizes = ['38.5', '39', '40', '40.5', '41', '42', '42.5', '43', '44', '44.5'];
    }

    // 3. Làm sạch tên sản phẩm
    const cleanProductName = stripHtmlTags(product.name);

    // 4. Gọi AI tư vấn size
    const recommendation = await recommendShoeSize(
      footLength,
      footWidth,
      cleanProductName,
      availableSizes,
      language || 'vi'
    );

    return ResponseWrapper.success(recommendation);
  } catch (error: any) {
    console.error('[API_AI_RECOMMEND_SIZE] Error:', error);
    return ResponseWrapper.serverError(
      'Không thể kết nối với AI tư vấn size. Vui lòng thử lại sau.'
    );
  }
}

// Giới hạn tần suất gọi API tư vấn size từ một IP: Tối đa 60 yêu cầu mỗi giờ
export const POST = withRateLimit(recommendSizeHandler, {
  tag: 'public_ai_recommend_size',
  limit: 60,
  windowMs: 60 * 60 * 1000,
});
