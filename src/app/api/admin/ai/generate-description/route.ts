import { NextRequest } from 'next/server';
import { generateProductDescription } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';

export async function POST(request: NextRequest) {
  try {
    const admin = await checkAdminAuth();
    if (!admin) return ResponseWrapper.unauthorized();

    const body = await request.json();
    const { productName, category, keywords } = body;

    if (!productName) {
      return ResponseWrapper.error('Tên sản phẩm là bắt buộc để tạo mô tả', 400);
    }

    const description = await generateProductDescription(productName, category, keywords);

    return ResponseWrapper.success({ description });
  } catch (error: any) {
    console.error('AI API Error:', error);
    return ResponseWrapper.serverError('Không thể kết nối với AI Gemini. Vui lòng thử lại sau.');
  }
}
