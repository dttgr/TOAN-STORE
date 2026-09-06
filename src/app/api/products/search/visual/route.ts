import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { products, productImages, categories } from '@/lib/db/schema';
import { eq, and, sql, inArray } from 'drizzle-orm';
import { searchProductsByImage } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

async function visualSearchHandler(request: NextRequest) {
  try {
    const body = await request.json();
    const { image } = body; // base64 string

    if (!image) {
      return ResponseWrapper.error('Thiếu dữ liệu hình ảnh (base64)', 400);
    }

    // Làm sạch và kiểm tra tiền tố base64, đồng thời phát hiện MIME type
    let base64Data = image;
    let mimeTypeHint: string | undefined;

    if (image.includes(';base64,')) {
      const parts = image.split(';base64,');
      base64Data = parts[1];
      // Trích xuất mime type từ data URI (vd: data:image/png;base64, ...)
      const mimeMatch = parts[0].match(/data:([^;]+)/);
      if (mimeMatch) mimeTypeHint = mimeMatch[1];
    }

    // Giới hạn kích thước ảnh base64 (tối đa 4MB để tránh quá tải payload)
    if (Buffer.byteLength(base64Data, 'base64') > 4 * 1024 * 1024) {
      return ResponseWrapper.error('Kích thước ảnh vượt quá giới hạn cho phép (tối đa 4MB)', 400);
    }

    // 1. Lấy danh sách 40 sản phẩm hoạt động để làm dữ liệu so khớp cho AI
    // Chỉ lấy các trường cơ bản để tiết kiệm tokens
    const availableProducts = await db
      .select({
        id: products.id,
        name: products.name,
        category: categories.name,
        description: products.description,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(and(eq(products.isActive, 1), sql`${products.deletedAt} IS NULL`))
      .limit(40);

    if (availableProducts.length === 0) {
      return ResponseWrapper.success([]);
    }

    // Đảm bảo kiểu dữ liệu type-safe (loại bỏ kiểu null và undefined) cho tham số AI
    const formattedProducts = availableProducts.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category || 'Shoes',
      description: p.description || '',
    }));

    // 2. Gọi AI Gemini Vision so khớp ảnh với danh sách sản phẩm
    const matchResults = await searchProductsByImage(base64Data, formattedProducts, mimeTypeHint);

    if (!matchResults || matchResults.length === 0) {
      return ResponseWrapper.success([]);
    }

    // Lọc ra các sản phẩm có điểm khớp > 40
    const filteredMatches = matchResults
      .filter((m) => m.matchScore > 40)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 5); // Lấy top 5 sản phẩm tương tự nhất

    if (filteredMatches.length === 0) {
      return ResponseWrapper.success([]);
    }

    const matchedIds = filteredMatches.map((m) => m.productId);

    // 3. Lấy thông tin chi tiết đầy đủ của các sản phẩm khớp để trả về cho UI
    const enrichedProducts = await db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        priceCache: products.priceCache,
        primaryImage: sql<string>`(SELECT url FROM product_images WHERE product_id = ${products.id} AND is_main = 1 LIMIT 1)`,
        categoryName: categories.name,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(inArray(products.id, matchedIds));

    // Gom thông tin điểm khớp và lý do từ AI vào kết quả trả về
    const result = enrichedProducts
      .map((p) => {
        const match = filteredMatches.find((m) => m.productId === p.id);
        return {
          ...p,
          matchScore: match?.matchScore || 0,
          matchReason: match?.reason || '',
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore);

    return ResponseWrapper.success(result);
  } catch (error: any) {
    console.warn('[API_VISUAL_SEARCH] Circuit Breaker / API Fallback:', error?.message || error);
    return ResponseWrapper.success(
      [],
      'Hệ thống AI tìm kiếm bằng hình ảnh đang quá tải. Vui lòng thử lại sau.'
    );
  }
}

// Bảo mật: Giới hạn tần suất gọi API Vision đắt đỏ
// Tối đa 15 yêu cầu mỗi 15 phút từ một IP để ngăn chặn tấn công Spam/DDoS
export const POST = withRateLimit(visualSearchHandler, {
  tag: 'public_ai_visual_search',
  limit: 15,
  windowMs: 15 * 60 * 1000,
});
