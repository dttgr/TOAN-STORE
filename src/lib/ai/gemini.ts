import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

/**
 * Tạo mô tả sản phẩm chuẩn SEO dựa trên tên và các thuộc tính cơ bản.
 */
export async function generateProductDescription(
  productName: string,
  category?: string,
  keywords?: string[]
) {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
      Bạn là một chuyên gia Copywriter chuyên nghiệp cho thương hiệu thời trang TOAN Store (Nike Authorized Dealer).
      Hãy viết một mô tả sản phẩm hấp dẫn, chuẩn SEO cho sản phẩm sau:
      - Tên sản phẩm: ${productName}
      - Danh mục: ${category || 'Giày & Thời trang'}
      - Từ khóa cần có: ${keywords?.join(', ') || ''}

      Yêu cầu:
      1. Ngôn ngữ: Tiếng Việt.
      2. Cấu trúc: 
         - Một đoạn giới thiệu ngắn cuốn hút.
         - Danh sách các đặc điểm nổi bật (bullet points).
         - Một câu kêu gọi mua hàng (CTA).
      3. Phong cách: Hiện đại, năng động, đẳng cấp như Nike.
      4. Định dạng: Chỉ trả về nội dung text, không bao gồm các lời dẫn giải khác.
    `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini Generate Error:', error);
    throw error;
  }
}

/**
 * Tóm tắt phản hồi của khách hàng.
 */
export async function summarizeReviews(reviews: string[]) {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
      Dưới đây là danh sách các đánh giá của khách hàng về một sản phẩm. 
      Hãy tóm tắt ngắn gọn các ưu điểm và nhược điểm chính mà khách hàng đề cập:
      
      Reviews:
      ${reviews.map((r, i) => `${i + 1}. ${r}`).join('\n')}

      Yêu cầu: 
      - Xuất ra 2 danh sách: Ưu điểm và Nhược điểm.
      - Ngôn ngữ: Tiếng Việt.
    `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini Summarize Error:', error);
    throw error;
  }
}
