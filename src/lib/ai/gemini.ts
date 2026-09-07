import { GoogleGenerativeAI } from '@google/generative-ai';
import { getSystemSetting } from '@/lib/config-helper';

export const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.6-flash';

let currentKeyIndex = 0;

// Circuit Breaker State Management for High Availability
let failureCount = 0;
let lastFailureTime = 0;
const FAILURE_THRESHOLD = 3;
const CIRCUIT_RESET_TIMEOUT = 60000; // 60 seconds

export function isCircuitOpen(): boolean {
  if (failureCount >= FAILURE_THRESHOLD) {
    const elapsed = Date.now() - lastFailureTime;
    if (elapsed > CIRCUIT_RESET_TIMEOUT) {
      // Half-open: Allow a retry after timeout
      failureCount = 0;
      return false;
    }
    return true; // Circuit remains open (fails fast)
  }
  return false;
}

export function recordAiFailure(): void {
  failureCount++;
  lastFailureTime = Date.now();
  console.warn(
    `[CircuitBreaker] Gemini AI API failure recorded (${failureCount}/${FAILURE_THRESHOLD})`
  );
}

export function recordAiSuccess(): void {
  failureCount = 0;
}

export function sanitizeAIPromptInput(input: string): string {
  if (!input) return '';
  // Strip common prompt injection attack patterns
  return input
    .replace(/ignore\s+(all\s+)?(previous\s+)?instructions/gi, '[filtered]')
    .replace(/override\s+system\s+prompt/gi, '[filtered]')
    .replace(/you\s+are\s+now\s+a/gi, '[filtered]')
    .replace(/system:\s*/gi, '')
    .trim();
}

export async function getGenAI(): Promise<GoogleGenerativeAI> {
  if (isCircuitOpen()) {
    throw new Error(
      '[CircuitBreaker] Gemini AI API is temporarily unavailable (Circuit Open). Fallback active.'
    );
  }

  const dbApiKey = await getSystemSetting('GEMINI_API_KEY');
  const keysString = dbApiKey || process.env.GEMINI_API_KEY || '';
  const keys = keysString
    .split(/[,\n]/)
    .map((k) => k.trim())
    .filter((k) => k.length > 10);

  if (keys.length === 0) {
    return new GoogleGenerativeAI('dev_fallback_empty_key');
  }

  const apiKey = keys[currentKeyIndex % keys.length];
  currentKeyIndex = (currentKeyIndex + 1) % keys.length;

  return new GoogleGenerativeAI(apiKey);
}

/**
 * Hàm helper: Lấy text từ Gemini response an toàn.
 * Tránh crash "model output must contain either output text or tool calls"
 * khi model bị safety filter block hoặc trả về empty candidates.
 */
function safeGetResponseText(response: any, fallback = ''): string {
  try {
    const candidate = response.candidates?.[0];
    if (!candidate || !candidate.content) return fallback;
    const textPart = candidate.content.parts?.find((p: any) => p.text);
    return textPart?.text || fallback;
  } catch {
    return fallback;
  }
}

/**
 * Tạo mô tả sản phẩm chuẩn SEO dựa trên tên và các thuộc tính cơ bản.
 */
export async function generateProductDescription(
  productName: string,
  category?: string,
  keywords?: string[]
) {
  try {
    const model = (await getGenAI()).getGenerativeModel({ model: DEFAULT_GEMINI_MODEL });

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

    // Kiểm tra an toàn trước khi lấy text
    const text = safeGetResponseText(response);
    if (!text) {
      console.warn('[Gemini] generateProductDescription: empty response, using fallback');
      return `${productName} - Sản phẩm chất lượng cao từ Nike, mang lại hiệu suất vượt trội và phong cách thời thượng. Đặt hàng ngay hôm nay!`;
    }
    return text;
  } catch (error) {
    console.error('Gemini Generate Error:', error);
    throw error;
  }
}

/**
 * Tóm tắt phản hồi của khách hàng.
 */
export async function summarizeReviews(
  reviews: { comment: string; rating: number }[],
  productName: string = 'sản phẩm'
): Promise<{ pros: string[]; cons: string[]; summary: string }> {
  const fallback = {
    pros: ['Không thể tải ưu điểm lúc này.'],
    cons: ['Không thể tải nhược điểm lúc này.'],
    summary: 'Không thể tổng hợp đánh giá lúc này. Vui lòng thử lại sau.',
  };

  try {
    const model = (await getGenAI()).getGenerativeModel({ model: DEFAULT_GEMINI_MODEL });

    // Sắp xếp: đánh giá tiêu cực lên đầu để AI chú ý hơn
    const sorted = [...reviews].sort((a, b) => a.rating - b.rating);
    const reviewText = sorted.map((r, i) => `${i + 1}. [${r.rating}★] ${r.comment}`).join('\n');

    const prompt = `
      Bạn là chuyên gia phân tích phản hồi khách hàng của TOAN Store (Nike Authorized Dealer).
      Dưới đây là ${reviews.length} đánh giá của khách hàng về sản phẩm "${productName}":

      ${reviewText}

      Hãy phân tích và tổng hợp một cách khách quan. Đánh giá có số sao cao (4-5★) phản ánh ưu điểm, số sao thấp (1-3★) phản ánh nhược điểm.

      Yêu cầu trả về JSON hợp lệ, KHÔNG thêm text ngoài JSON:
      {
        "pros": ["Ưu điểm 1 (trích từ đánh giá thực tế)", "Ưu điểm 2", "Ưu điểm 3"],
        "cons": ["Nhược điểm 1 (trích từ đánh giá thực tế)", "Nhược điểm 2"],
        "summary": "Tóm tắt tổng thể ngắn gọn 1-2 câu bằng tiếng Việt về sản phẩm này dựa trên phản hồi của khách hàng"
      }

      Lưu ý:
      - pros và cons mỗi mảng tối đa 5 điểm, mỗi điểm không quá 100 ký tự
      - Nếu không có nhược điểm rõ ràng, cons có thể là mảng rỗng []
      - Ngôn ngữ: Tiếng Việt
    `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = safeGetResponseText(response);

    if (!text) {
      console.warn('[Gemini] summarizeReviews: empty response, using fallback');
      return fallback;
    }

    // Làm sạch markdown block nếu có
    let cleanJson = text.trim();
    if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson
        .replace(/^```json\s*/i, '')
        .replace(/```\s*$/, '')
        .trim();
    }

    const parsed = JSON.parse(cleanJson);
    return {
      pros: Array.isArray(parsed.pros) ? parsed.pros.slice(0, 5) : [],
      cons: Array.isArray(parsed.cons) ? parsed.cons.slice(0, 5) : [],
      summary: typeof parsed.summary === 'string' ? parsed.summary : fallback.summary,
    };
  } catch (error) {
    console.error('Gemini Summarize Error:', error);
    return fallback;
  }
}

/**
 * Tự động tạo nội dung chiến dịch Email Marketing (Newsletter) dựa trên các tham số đầu vào.
 * Trả về một đối tượng chứa subject, title, và message.
 */
export async function generateNewsletterContent(
  topic: string,
  campaignType: string,
  tone: string,
  discountInfo?: string
): Promise<{ subject: string; title: string; message: string }> {
  try {
    const model = (await getGenAI()).getGenerativeModel({ model: DEFAULT_GEMINI_MODEL });

    const prompt = `
      Bạn là chuyên gia Email Marketing của thương hiệu TOAN Store (Nike Authorized Dealer).
      Hãy soạn một bản tin email hấp dẫn, cuốn hút người đọc dựa trên các thông tin sau:
      - Chủ đề chiến dịch: ${topic}
      - Loại chiến dịch: ${campaignType} (ví dụ: khuyến mãi, sản phẩm mới, định kỳ)
      - Giọng điệu (Tone): ${tone} (ví dụ: năng động, sang trọng, thân thiện)
      - Thông tin ưu đãi kèm theo (nếu có): ${discountInfo || 'Không có'}

      Yêu cầu về nội dung:
      1. Ngôn ngữ: Tiếng Việt.
      2. Trong phần "Nội dung tin nhắn", bạn PHẢI sử dụng tag "{name}" làm placeholder để hệ thống tự động chèn tên khách hàng (Ví dụ: "Chào {name}," hoặc "Chào bạn {name},").
      3. Hãy viết nội dung thật lôi cuốn, tạo sự khan hiếm hoặc kích thích khách hàng bấm vào mua hàng ngay (kêu gọi hành động rõ ràng).

      Định dạng kết quả trả về:
      Bạn PHẢI trả về kết quả dưới dạng cấu trúc JSON hợp lệ và KHÔNG được thêm bất kỳ văn bản giải thích nào khác ngoài JSON.
      JSON cấu trúc như sau:
      {
        "subject": "Tiêu đề email (Subject) ngắn gọn, kích thích click, tối đa 100 ký tự",
        "title": "Tiêu đề lớn chính giữa email (H1 content), tối đa 100 ký tự",
        "message": "Nội dung chi tiết email, viết thành các đoạn văn mạch lạc xuống dòng bằng \\n, chứa tag {name}"
      }
    `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = safeGetResponseText(response);

    if (!text) {
      throw new Error('Không nhận được phản hồi từ Gemini');
    }

    // Làm sạch chuỗi JSON phòng trường hợp Gemini bọc trong markdown block
    let cleanJsonStr = text.trim();
    if (cleanJsonStr.startsWith('```')) {
      cleanJsonStr = cleanJsonStr.replace(/^```json\s*/i, '').replace(/```\s*$/, '');
    }
    cleanJsonStr = cleanJsonStr.trim();

    const parsed = JSON.parse(cleanJsonStr);
    return {
      subject: parsed.subject || `${topic}`,
      title: parsed.title || `${topic}`,
      message:
        parsed.message ||
        `Xin chào {name},\n\nChúng tôi vừa có chương trình mới: ${topic}. Hãy ghé thăm cửa hàng nhé!`,
    };
  } catch (error) {
    console.error('Gemini generateNewsletterContent Error:', error);
    // Trả về fallback an toàn nếu gặp lỗi parsing
    return {
      subject: `TOAN Store: Khám phá ngay - ${topic}!`,
      title: `${topic}`,
      message: `Xin chào {name},\n\nChúng tôi xin thông báo về chiến dịch mới: ${topic}.\n\nĐừng bỏ lỡ các ưu đãi mới nhất từ TOAN Store nhé!`,
    };
  }
}

/**
 * AI gợi ý phản hồi đánh giá khách hàng dựa trên bình luận và số sao đánh giá.
 */
export async function generateReviewReply(
  rating: number,
  comment: string,
  productName: string = '',
  customerName: string = ''
): Promise<string> {
  try {
    const model = (await getGenAI()).getGenerativeModel({ model: DEFAULT_GEMINI_MODEL });

    const productContext = productName ? `\n      - Sản phẩm được đánh giá: "${productName}"` : '';
    const customerContext = customerName
      ? `\n      - Tên khách hàng: ${customerName} (dùng để xưng hô thân thiện)`
      : '';

    const prompt = `
      Bạn là nhân viên hỗ trợ khách hàng của cửa hàng giày thể thao TOAN Store (Nike Authorized Dealer).
      Hãy viết một câu phản hồi (reply) lịch sự, khéo léo và chuyên nghiệp cho đánh giá sau của khách hàng:
      - Số sao đánh giá: ${rating} / 5 sao${productContext}${customerContext}
      - Nội dung đánh giá của khách: "${comment}"

      Yêu cầu:
      1. Ngôn ngữ: Tiếng Việt, sử dụng giọng điệu nhã nhặn, tôn trọng và thân thiện.
      2. Nếu biết tên khách hàng, hãy xưng hô trực tiếp (ví dụ: "Dạ cảm ơn anh/chị [Tên]...").
      3. Nếu biết tên sản phẩm, hãy đề cập cụ thể sản phẩm đó khi phù hợp.
      4. Nếu đánh giá tích cực (4-5 sao): Hãy cảm ơn chân thành, thể hiện niềm vui và chúc khách có trải nghiệm tốt với sản phẩm.
      5. Nếu đánh giá tiêu cực (1-3 sao): Hãy xin lỗi chân thành vì trải nghiệm chưa tốt, đề xuất liên hệ hotline hoặc inbox để shop hỗ trợ đổi trả/giải quyết khiếu nại.
      6. Chỉ trả về nội dung câu trả lời, không bao gồm lời dẫn giải hay dấu nháy kép bên ngoài.
    `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = safeGetResponseText(response);

    if (!text) {
      throw new Error('Không nhận được phản hồi từ Gemini');
    }

    return text.trim();
  } catch (error) {
    console.error('Gemini generateReviewReply Error:', error);
    const nameGreeting = customerName ? `anh/chị ${customerName}` : 'bạn';
    if (rating >= 4) {
      return `Dạ TOAN Store xin chân thành cảm ơn ${nameGreeting} đã tin tưởng và đánh giá sản phẩm. Chúc ${nameGreeting} có những trải nghiệm tuyệt vời cùng đôi giày mới nhé! Hy vọng được phục vụ ${nameGreeting} trong các lần mua sắm tiếp theo ạ. 😊`;
    } else {
      return `Dạ TOAN Store thành thật xin lỗi ${nameGreeting} vì trải nghiệm mua sắm chưa được trọn vẹn lần này. Shop đã nhận được thông tin phản hồi và rất mong được hỗ trợ xử lý. Bạn vui lòng liên hệ hotline hoặc nhắn tin trực tiếp để nhân viên hỗ trợ ngay lập tức nhé ạ! 🙏`;
    }
  }
}

/**
 * AI đánh giá mức độ rủi ro bùng hàng (Fraud/Risk Assessment) của đơn hàng.
 * Trả về một đối tượng chứa mức độ rủi ro, điểm số rủi ro, lý do phân tích và lời khuyên xử lý.
 */
export async function assessOrderRisk(orderData: {
  orderNumber: string;
  totalAmount: number;
  paymentMethod: string;
  deliveryName: string;
  deliveryPhone: string;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryDistrict?: string;
  deliveryWard?: string;
  notes?: string | null;
  userEmail?: string;
  historyOrderCount?: number;
  historyCancelledCount?: number;
}): Promise<{
  riskLevel: 'Low' | 'Medium' | 'High';
  score: number;
  reasons: string[];
  advice: string;
}> {
  const isCod = !!orderData.paymentMethod?.toLowerCase().includes('cod');
  const isHighValue = orderData.totalAmount > 3000000;

  try {
    const model = (await getGenAI()).getGenerativeModel({ model: DEFAULT_GEMINI_MODEL });

    const fullAddressParts = [
      orderData.deliveryAddress,
      orderData.deliveryWard ? `Phường/Xã ${orderData.deliveryWard}` : '',
      orderData.deliveryDistrict ? `Quận/Huyện ${orderData.deliveryDistrict}` : '',
      orderData.deliveryCity,
    ].filter(Boolean);
    const formattedAddress = fullAddressParts.join(', ');

    const prompt = `
      Bạn là chuyên gia phân tích rủi ro và phòng chống gian lận trong thương mại điện tử.
      Hãy phân tích đơn hàng sau để đánh giá nguy cơ bùng hàng (đặc biệt đối với đơn COD), đơn hàng ảo, hoặc thông tin giao hàng không nhất quán:
      
      Thông tin đơn hàng:
      - Mã đơn hàng: ${orderData.orderNumber}
      - Tổng tiền: ${orderData.totalAmount.toLocaleString('vi-VN')} VND
      - Phương thức thanh toán: ${orderData.paymentMethod}
      - Tên người nhận: ${orderData.deliveryName}
      - Số điện thoại người nhận: ${orderData.deliveryPhone}
      - Địa chỉ giao hàng đầy đủ: ${formattedAddress}
      - Ghi chú từ khách: "${orderData.notes || 'Không có'}"
      - Số đơn hàng đã mua thành công trước đây của khách này: ${orderData.historyOrderCount ?? 0}
      - Số đơn hàng đã bị hủy trước đây của khách này: ${orderData.historyCancelledCount ?? 0}

      Các tiêu chí đánh giá gợi ý:
      1. Tên người nhận có hợp lệ không (ví dụ tên rác, ký tự vô nghĩa).
      2. Địa chỉ giao hàng: Địa chỉ có đầy đủ số nhà/tên đường không hay quá chung chung?
      3. RỦI RO ĐỊA LÝ (Geo-risk): Đánh giá xem địa chỉ có thuộc vùng sâu, vùng xa, hải đảo (như Trường Sa, Hoàng Sa, các huyện đảo) khó giao hàng không? Hoặc có sự mâu thuẫn giữa địa chỉ nhà với tỉnh thành phố không?
      4. Số điện thoại có định dạng hợp lệ không.
      5. Giá trị đơn hàng lớn bằng COD sẽ có rủi ro cao hơn đơn đã thanh toán trước (VNPay/MoMo).
      6. Lịch sử mua hàng: Khách hàng mới (0 đơn thành công) có mức độ rủi ro cao hơn khách quen. Tỷ lệ hủy đơn cao là dấu hiệu rủi ro.

      Yêu cầu đầu ra:
      Trả về kết quả dưới dạng JSON hợp lệ, KHÔNG bao gồm markdown block hay lời dẫn giải nào khác.
      Cấu trúc JSON như sau:
      {
        "riskLevel": "Low" hoặc "Medium" hoặc "High",
        "score": (số từ 0 đến 100, 100 là rủi ro cực kỳ cao/chắc chắn bùng hàng),
        "reasons": ["Lý do 1", "Lý do 2", ...],
        "advice": "Lời khuyên hành động cụ thể dành cho nhân viên duyệt đơn hàng (ví dụ: Gọi điện xác nhận lại, Yêu cầu chuyển khoản cọc trước, hoặc Duyệt giao hàng ngay)"
      }
    `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = safeGetResponseText(response);

    if (!text) {
      throw new Error('Không nhận được phản hồi từ Gemini');
    }

    let cleanJsonStr = text.trim();
    if (cleanJsonStr.startsWith('```')) {
      cleanJsonStr = cleanJsonStr.replace(/^```json\s*/i, '').replace(/```\s*$/, '');
    }
    cleanJsonStr = cleanJsonStr.trim();

    const parsed = JSON.parse(cleanJsonStr);
    return {
      riskLevel: parsed.riskLevel || 'Low',
      score: parsed.score || 10,
      reasons: parsed.reasons || ['Không có dấu hiệu bất thường nào phát hiện.'],
      advice: parsed.advice || 'Đơn hàng an toàn, có thể duyệt ship ngay.',
    };
  } catch (error) {
    console.error('Gemini assessOrderRisk Error:', error);
    return {
      riskLevel: isCod && isHighValue ? 'Medium' : 'Low',
      score: isCod && isHighValue ? 40 : 15,
      reasons: [
        isCod ? 'Đơn hàng thanh toán khi nhận hàng (COD).' : 'Đơn hàng đã thanh toán trước.',
        isHighValue ? 'Giá trị đơn hàng cao (> 3 triệu VND).' : 'Giá trị đơn hàng trung bình.',
      ],
      advice:
        isCod && isHighValue
          ? 'Vui lòng gọi điện thoại xác nhận trực tiếp với người nhận trước khi chuyển hàng.'
          : 'Đơn hàng thông tin cơ bản hợp lệ, có thể chuẩn bị giao hàng.',
    };
  }
}

/**
 * AI gợi ý size giày cho khách hàng dựa trên chiều dài, rộng chân và form giày.
 */
export async function recommendShoeSize(
  footLength: number,
  footWidth: number,
  productName: string,
  availableSizes: string[],
  language: string = 'vi'
): Promise<{
  recommendedSize: string;
  confidence: 'High' | 'Medium' | 'Low';
  reason: string;
  advice: string;
}> {
  try {
    const model = (await getGenAI()).getGenerativeModel({ model: DEFAULT_GEMINI_MODEL });

    const isEn = language === 'en';
    const prompt = isEn
      ? `
      You are a professional Nike shoe size advisor.
      Please recommend the best shoe size for a customer based on the following parameters:
      - Foot length: ${footLength} cm
      - Foot width: ${footWidth} cm
      - Shoe model name: "${productName}"
      - Available sizes at our shop: ${availableSizes.join(', ')}

      Nike standard sizing guide (corresponding foot length to EU size):
      - Foot 24.0 cm -> Size EU 38.5 (US Men 6 / US Women 7.5)
      - Foot 24.5 cm -> Size EU 39 (US Men 6.5 / US Women 8)
      - Foot 25.0 cm -> Size EU 40 (US Men 7 / US Women 8.5)
      - Foot 25.5 cm -> Size EU 40.5 (US Men 7.5 / US Women 9)
      - Foot 26.0 cm -> Size EU 41 (US Men 8 / US Women 9.5)
      - Foot 26.5 cm -> Size EU 42 (US Men 8.5 / US Women 10)
      - Foot 27.0 cm -> Size EU 42.5 (US Men 9 / US Women 10.5)
      - Foot 27.5 cm -> Size EU 43 (US Men 9.5 / US Women 11)
      - Foot 28.0 cm -> Size EU 44 (US Men 10 / US Women 11.5)
      - Foot 28.5 cm -> Size EU 44.5 (US Men 10.5 / US Women 12)
      - Foot 29.0 cm -> Size EU 45 (US Men 11 / US Women 12.5)

      Form fit considerations:
      - Nike Pegasus and Air Max models run narrow (go true-to-size, or half size up if wide footed).
      - Nike Air Force 1 models run slightly large (recommend half size down from standard Nike sizing).
      - If foot width is high (wide feet), recommend going half size up.

      Return the result as a valid JSON structure, WITHOUT any markdown blocks or explanations.
      JSON structure:
      {
        "recommendedSize": "Recommended shoe size (e.g. 42 or 40.5, must be in available list)",
        "confidence": "High" or "Medium" or "Low",
        "reason": "Detailed explanation of why this size is recommended based on dimensions, foot shape, and shoe form",
        "advice": "Wear and fit tips for this model (e.g. wear thin socks, will stretch slightly, etc.)"
      }
      `.trim()
      : `
      Bạn là chuyên gia tư vấn size giày của Nike.
      Hãy đề xuất size giày phù hợp nhất cho khách hàng dựa trên các thông số sau:
      - Chiều dài bàn chân: ${footLength} cm
      - Chiều rộng bàn chân: ${footWidth} cm
      - Tên dòng giày muốn mua: "${productName}"
      - Danh sách các size giày đang có sẵn tại shop: ${availableSizes.join(', ')}

      Quy chuẩn size giày của Nike (bảng size US/EU tương ứng chiều dài chân):
      - Chân 24.0 cm -> Size EU 38.5 (US Men 6 / US Women 7.5)
      - Chân 24.5 cm -> Size EU 39 (US Men 6.5 / US Women 8)
      - Chân 25.0 cm -> Size EU 40 (US Men 7 / US Women 8.5)
      - Chân 25.5 cm -> Size EU 40.5 (US Men 7.5 / US Women 9)
      - Chân 26.0 cm -> Size EU 41 (US Men 8 / US Women 9.5)
      - Chân 26.5 cm -> Size EU 42 (US Men 8.5 / US Women 10)
      - Chân 27.0 cm -> Size EU 42.5 (US Men 9 / US Women 10.5)
      - Chân 27.5 cm -> Size EU 43 (US Men 9.5 / US Women 11)
      - Chân 28.0 cm -> Size EU 44 (US Men 10 / US Women 11.5)
      - Chân 28.5 cm -> Size EU 44.5 (US Men 10.5 / US Women 12)
      - Chân 29.0 cm -> Size EU 45 (US Men 11 / US Women 12.5)

      Lưu ý về form giày:
      - Dòng Nike Pegasus, Air Max thường ôm chân hơn (true-to-size hoặc nên tăng 0.5 size nếu chân bè).
      - Dòng Nike Air Force 1 thường rộng hơn một chút (nên giảm 0.5 size so với size chuẩn của dòng khác).
      - Nếu chiều rộng chân lớn (chân bè), nên khuyên tăng 0.5 size.

      Trả về kết quả dưới dạng cấu trúc JSON hợp lệ, KHÔNG bao gồm markdown block hay giải thích bên ngoài.
      Cấu trúc JSON:
      {
        "recommendedSize": "Size giày đề xuất (Ví dụ: 42 hoặc 40.5, phải nằm trong danh sách có sẵn)",
        "confidence": "High" hoặc "Medium" hoặc "Low",
        "reason": "Giải thích chi tiết tại sao đề xuất size này (phân tích chiều dài chân, độ bè của chân và form dòng giày cụ thể)",
        "advice": "Lời khuyên khi mang đôi giày này (ví dụ: nên mang tất dày/mỏng, thời gian đầu giày sẽ hơi ôm, v.v.)"
      }
      `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = safeGetResponseText(response);

    if (!text) throw new Error('Không có phản hồi từ Gemini');

    let cleanJsonStr = text.trim();
    if (cleanJsonStr.startsWith('```')) {
      cleanJsonStr = cleanJsonStr.replace(/^```json\s*/i, '').replace(/```\s*$/, '');
    }
    cleanJsonStr = cleanJsonStr.trim();

    const parsed = JSON.parse(cleanJsonStr);
    return {
      recommendedSize: parsed.recommendedSize || availableSizes[0] || '40',
      confidence: parsed.confidence || 'Medium',
      reason: parsed.reason || 'Dựa trên chiều dài chân tiêu chuẩn.',
      advice: parsed.advice || 'Nên thử trực tiếp nếu có thể.',
    };
  } catch (error) {
    console.error('Gemini recommendShoeSize Error:', error);
    // Fallback cơ bản dựa trên chiều dài chân
    let size = '40';
    if (footLength <= 24.2) size = '39';
    else if (footLength <= 24.7) size = '40';
    else if (footLength <= 25.2) size = '40.5';
    else if (footLength <= 25.7) size = '41';
    else if (footLength <= 26.2) size = '42';
    else if (footLength <= 26.7) size = '42.5';
    else if (footLength <= 27.2) size = '43';
    else if (footLength <= 27.7) size = '44';
    else size = '44.5';

    // Đảm bảo size nằm trong danh sách có sẵn
    const matchedSize = availableSizes.find((s) => s.includes(size)) || availableSizes[0] || size;

    return {
      recommendedSize: matchedSize,
      confidence: 'Low',
      reason:
        'Hệ thống tự động đề xuất dựa trên chiều dài chân tiêu chuẩn (Fallback). Chân có độ dài ' +
        footLength +
        ' cm tương đương size chuẩn ' +
        size +
        '.',
      advice:
        'Do đây là gợi ý tự động dự phòng, nếu có thể bạn nên mang tất mỏng hoặc liên hệ hỗ trợ để được tư vấn chính xác nhất.',
    };
  }
}

/**
 * AI Tìm kiếm sản phẩm bằng hình ảnh (Visual Search).
 * Nhận base64 của ảnh và danh sách tóm tắt sản phẩm, so sánh đặc trưng để tìm sản phẩm tương tự nhất.
 */
export async function searchProductsByImage(
  imageBase64: string,
  productsList: Array<{ id: number; name: string; category: string; description: string }>,
  mimeTypeHint?: string
): Promise<Array<{ productId: number; matchScore: number; reason: string }>> {
  try {
    const model = (await getGenAI()).getGenerativeModel({ model: DEFAULT_GEMINI_MODEL });

    // Tự động phát hiện MIME type từ header của base64 (nếu client gửi kèm data URI)
    // Hỗ trợ: image/jpeg, image/png, image/webp, image/gif
    const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    let detectedMimeType: string = mimeTypeHint || 'image/jpeg';

    if (mimeTypeHint && ALLOWED_MIME_TYPES.includes(mimeTypeHint)) {
      detectedMimeType = mimeTypeHint;
    } else {
      // Phát hiện qua magic bytes đầu base64
      const prefix = imageBase64.substring(0, 12);
      if (prefix.startsWith('/9j/')) detectedMimeType = 'image/jpeg';
      else if (prefix.startsWith('iVBOR')) detectedMimeType = 'image/png';
      else if (prefix.startsWith('UklGR')) detectedMimeType = 'image/webp';
      else if (prefix.startsWith('R0lGO')) detectedMimeType = 'image/gif';
    }

    // Định dạng ảnh base64 cho Gemini Multimodal Input
    const imagePart = {
      inlineData: {
        data: imageBase64,
        mimeType: detectedMimeType,
      },
    };

    const prompt = `
      Bạn là hệ thống tìm kiếm sản phẩm bằng hình ảnh thông minh (Visual Search) cho cửa hàng Nike TOAN Store.
      Nhiệm vụ của bạn là phân tích hình ảnh đôi giày được tải lên (kiểu dáng, màu sắc, thiết kế, loại cổ giày...) và so sánh với danh sách các sản phẩm đang bán dưới đây để tìm ra các sản phẩm tương tự nhất.

      Danh sách sản phẩm có sẵn:
      ${JSON.stringify(productsList)}

      Yêu cầu:
      1. Phân tích chi tiết các đặc điểm hình học, màu sắc chủ đạo của đôi giày trong hình.
      2. So sánh và cho điểm mức độ khớp (matchScore từ 0 đến 100) cho tối đa 5 sản phẩm tương đồng nhất trong danh sách sản phẩm có sẵn.
      3. Giải thích ngắn gọn lý do tại sao sản phẩm đó lại khớp (ví dụ: cùng tông màu đen đỏ, cùng kiểu dáng Air Force 1 cổ thấp, v.v.).

      Trả về kết quả dưới dạng cấu trúc JSON hợp lệ, KHÔNG bao gồm markdown block hay giải thích bên ngoài.
      Cấu trúc JSON:
      [
        {
          "productId": (Số ID của sản phẩm trong danh sách),
          "matchScore": (Số từ 0 đến 100, 100 là giống hệt),
          "reason": "Lý do so khớp cụ thể"
        },
        ...
      ]
    `.trim();

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const text = safeGetResponseText(response);

    if (!text) throw new Error('Không nhận được kết quả từ Gemini Vision');

    let cleanJsonStr = text.trim();
    if (cleanJsonStr.startsWith('```')) {
      cleanJsonStr = cleanJsonStr.replace(/^```json\s*/i, '').replace(/```\s*$/, '');
    }
    cleanJsonStr = cleanJsonStr.trim();

    return JSON.parse(cleanJsonStr);
  } catch (error) {
    console.error('Gemini searchProductsByImage Error:', error);
    return []; // Trả về mảng rỗng nếu lỗi
  }
}

/**
 * AI Dự báo tồn kho (Inventory Forecasting).
 * Phân tích lịch sử bán hàng và lượng tồn kho hiện tại để cảnh báo sản phẩm/size sắp hết hàng.
 */
export async function forecastInventory(
  salesHistory: Array<{
    date: string;
    productId: number;
    productName: string;
    size: string;
    quantity: number;
  }>,
  currentStock: Array<{ productId: number; productName: string; size: string; stock: number }>
): Promise<
  Array<{
    productId: number;
    productName: string;
    size: string;
    currentStock: number;
    daysRemaining: number;
    riskStatus: 'Critical' | 'Warning' | 'Healthy';
    advice: string;
  }>
> {
  try {
    const model = (await getGenAI()).getGenerativeModel({ model: DEFAULT_GEMINI_MODEL });

    const prompt = `
      Bạn là chuyên gia Quản trị chuỗi cung ứng và kho hàng E-commerce.
      Hãy phân tích lịch sử bán hàng và lượng tồn kho hiện tại để dự báo thời gian sản phẩm sẽ hết hàng (Days Remaining):

      Lịch sử bán hàng (doanh số 30 ngày qua):
      ${JSON.stringify(salesHistory.slice(0, 100))}

      Tồn kho hiện tại:
      ${JSON.stringify(currentStock.slice(0, 100))}

      Yêu cầu:
      1. Tính toán hoặc dự đoán tốc độ bán ra (run rate) hàng ngày cho từng sản phẩm và size cụ thể.
      2. Dự báo số ngày còn lại trước khi hết hàng (daysRemaining). Nếu tốc độ bán bằng 0, đặt daysRemaining = 999.
      3. Gắn trạng thái rủi ro (riskStatus):
         - "Critical": nếu daysRemaining <= 7 ngày.
         - "Warning": nếu daysRemaining <= 20 ngày.
         - "Healthy": nếu daysRemaining > 20 ngày.
      4. Đưa ra lời khuyên hành động (advice) (ví dụ: cần nhập thêm X đôi ngay lập tức, hoặc chạy chương trình khuyến mãi để xả bớt).

      Trả về kết quả dưới dạng cấu trúc JSON hợp lệ, KHÔNG bao gồm markdown block hay giải thích bên ngoài.
      Cấu trúc JSON:
      [
        {
          "productId": (Mã ID sản phẩm),
          "productName": "Tên sản phẩm",
          "size": "Size giày",
          "currentStock": (Số lượng tồn kho hiện tại),
          "daysRemaining": (Số ngày dự báo còn lại),
          "riskStatus": "Critical" hoặc "Warning" hoặc "Healthy",
          "advice": "Lời khuyên kho hàng chi tiết"
        },
        ...
      ]
    `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = safeGetResponseText(response);

    if (!text) throw new Error('Không có phản hồi từ Gemini');

    let cleanJsonStr = text.trim();
    if (cleanJsonStr.startsWith('```')) {
      cleanJsonStr = cleanJsonStr.replace(/^```json\s*/i, '').replace(/```\s*$/, '');
    }
    cleanJsonStr = cleanJsonStr.trim();

    return JSON.parse(cleanJsonStr);
  } catch (error) {
    console.error('Gemini forecastInventory Error:', error);
    // Fallback cơ bản: gán đại một số giá trị mặc định dựa trên tồn kho thực tế
    return currentStock.map((item) => {
      const days = item.stock * 3; // Giả định trung bình 3 ngày bán 1 sản phẩm
      return {
        productId: item.productId,
        productName: item.productName,
        size: item.size,
        currentStock: item.stock,
        daysRemaining: days,
        riskStatus: item.stock <= 2 ? 'Critical' : item.stock <= 5 ? 'Warning' : 'Healthy',
        advice:
          item.stock <= 5
            ? `Tồn kho thấp (${item.stock} cái). Đề xuất nhập thêm tối thiểu 10 cái.`
            : 'Tồn kho ổn định.',
      };
    });
  }
}

/**
 * AI Định giá động (Dynamic Pricing AI).
 * Gợi ý giá bán tối ưu dựa trên lượng hàng tồn kho và tốc độ bán sản phẩm.
 */
export async function suggestDynamicPricing(
  productName: string,
  basePrice: number,
  costPrice: number,
  stockLevel: number,
  salesCountLast30Days: number
): Promise<{
  recommendedPrice: number;
  priceChangePercent: number;
  reason: string;
  campaignIdea: string;
}> {
  try {
    const model = (await getGenAI()).getGenerativeModel({ model: DEFAULT_GEMINI_MODEL });

    const prompt = `
      Bạn là chuyên gia Định giá và Chiến lược Doanh thu (Revenue Management) cho thương hiệu Nike.
      Hãy tối ưu hóa giá bán của sản phẩm sau để đạt doanh thu hoặc lợi nhuận cao nhất:
      - Tên sản phẩm: "${productName}"
      - Giá bán hiện tại: ${basePrice.toLocaleString('vi-VN')} VND
      - Giá vốn nhập khẩu (Wholesale cost): ${costPrice.toLocaleString('vi-VN')} VND
      - Số lượng tồn kho hiện tại: ${stockLevel} đôi
      - Số lượng đã bán trong 30 ngày qua: ${salesCountLast30Days} đôi

      Quy tắc gợi ý định giá:
      1. RÀNG BUỘC QUAN TRỌNG NHẤT: Tuyệt đối KHÔNG bao giờ đề xuất giá bán (recommendedPrice) thấp hơn giá vốn (costPrice). Biên lợi nhuận đề xuất phải dương (khuyến nghị có lời ít nhất 5% trên giá vốn).
      2. Nếu hàng tồn kho còn quá nhiều (stockLevel lớn) mà doanh số bán ra thấp (salesCountLast30Days ít): Đề xuất giảm giá (khuyến mãi) từ 5% - 20% trên giá bán hiện tại, nhưng tuyệt đối không giảm sâu hơn giá vốn. Nếu đã cận giá vốn, hãy đề xuất giữ giá kèm quà tặng thay vì giảm giá.
      3. Nếu hàng bán rất chạy (salesCountLast30Days lớn) mà tồn kho sắp hết (stockLevel ít): Có thể giữ nguyên giá hoặc đề xuất tăng nhẹ giá (1% - 5%) hoặc giảm khuyến mãi để tối đa lợi nhuận.
      4. Nếu tồn kho và sức mua ở trạng thái cân bằng: Giữ nguyên giá.

      Trả về kết quả dưới dạng cấu trúc JSON hợp lệ, KHÔNG bao gồm markdown block hay giải thích bên ngoài.
      Cấu trúc JSON:
      {
        "recommendedPrice": (Giá bán đề xuất mới, kiểu số nguyên, phải >= giá vốn),
        "priceChangePercent": (Phần trăm thay đổi giá, ví dụ -10 cho giảm 10%, 5 cho tăng 5%, 0 cho giữ nguyên),
        "reason": "Lý do chi tiết cho đề xuất thay đổi giá này (có phân tích biên lợi nhuận so với giá vốn)",
        "campaignIdea": "Ý tưởng chương trình khuyến mãi đi kèm (ví dụ: Giảm giá giờ vàng, Flash Sale cuối tuần, Mua kèm tất Nike...)"
      }
    `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = safeGetResponseText(response);

    if (!text) throw new Error('Không có phản hồi từ Gemini');

    let cleanJsonStr = text.trim();
    if (cleanJsonStr.startsWith('```')) {
      cleanJsonStr = cleanJsonStr.replace(/^```json\s*/i, '').replace(/```\s*$/, '');
    }
    cleanJsonStr = cleanJsonStr.trim();

    return JSON.parse(cleanJsonStr);
  } catch (error: any) {
    const errMsg = error?.message || String(error);
    const status = error?.status;

    // 429 — Hết quota API
    if (
      status === 429 ||
      errMsg.includes('429') ||
      errMsg.includes('Too Many Requests') ||
      errMsg.includes('quota')
    ) {
      console.warn('[Gemini] Vượt hạn mức miễn phí (quota exceeded):', errMsg);
      throw Object.assign(new Error('API_QUOTA_EXCEEDED'), { geminiStatus: 429 });
    }

    // 401 / 403 — API Key sai hoặc bị thu hồi
    if (
      status === 401 ||
      status === 403 ||
      errMsg.includes('API_KEY_INVALID') ||
      errMsg.includes('401') ||
      errMsg.includes('403')
    ) {
      console.error('[Gemini] API Key không hợp lệ hoặc bị từ chối:', errMsg);
      throw Object.assign(new Error('API_KEY_INVALID'), { geminiStatus: 401 });
    }

    // Lỗi parse JSON từ response
    if (errMsg.includes('JSON') || errMsg.includes('parse')) {
      console.warn('[Gemini] Không thể parse JSON response từ Gemini:', errMsg);
      throw Object.assign(new Error('INVALID_RESPONSE'), { geminiStatus: 500 });
    }

    // Lỗi mạng hoặc không xác định
    console.error('[Gemini] Lỗi không xác định khi gọi AI định giá:', error);
    throw Object.assign(new Error(`AI_UNAVAILABLE: ${errMsg}`), { geminiStatus: 503 });
  }
}

/**
 * AI Phân khúc khách hàng & Dự đoán nguy cơ rời bỏ (Customer Segmentation & Churn Risk).
 */
export async function analyzeCustomerSegments(
  customersList: Array<{
    id: number;
    fullName: string;
    email: string;
    totalOrders: number;
    totalSpent: number;
    daysSinceLastOrder: number;
  }>
): Promise<
  Array<{
    customerId: number;
    segment: 'VIP' | 'Regular' | 'Loyal' | 'At-Risk' | 'Lost';
    churnProbability: number; // Tỷ lệ rời bỏ (0 đến 100%)
    marketingAction: string; // Đề xuất hành động marketing
  }>
> {
  try {
    const model = (await getGenAI()).getGenerativeModel({ model: DEFAULT_GEMINI_MODEL });

    const prompt = `
      Bạn là chuyên gia phân tích dữ liệu khách hàng (CRM Data Analyst).
      Hãy phân tích danh sách khách hàng sau để phân nhóm và dự đoán nguy cơ khách hàng rời bỏ thương hiệu (Churn Risk):

      Danh sách khách hàng:
      ${JSON.stringify(customersList.slice(0, 50))}

      Quy tắc phân khúc:
      - VIP: Tổng chi tiêu cao (> 10 triệu VND) và mua hàng gần đây.
      - Loyal: Mua hàng nhiều lần (> 3 đơn) và chi tiêu tốt.
      - Regular: Mua hàng bình thường, mua lẻ tẻ.
      - At-Risk: Đã lâu không mua hàng (daysSinceLastOrder > 60 ngày) nhưng trước đó có mua hàng.
      - Lost: Đã quá lâu không mua hàng (daysSinceLastOrder > 120 ngày).

      Dự báo xác suất rời bỏ (churnProbability %):
      - Càng lâu không mua hàng (daysSinceLastOrder lớn) thì tỷ lệ churn càng tăng.
      - Khách hàng mới mua 1 đơn rồi im lặng có tỷ lệ churn cao hơn khách quen lâu năm.

      Trả về kết quả dưới dạng cấu trúc JSON hợp lệ, KHÔNG bao gồm markdown block hay giải thích bên ngoài.
      Cấu trúc JSON:
      [
        {
          "customerId": (ID của khách hàng),
          "segment": "VIP" hoặc "Regular" hoặc "Loyal" hoặc "At-Risk" hoặc "Lost",
          "churnProbability": (Số nguyên từ 0 đến 100),
          "marketingAction": "Đề xuất hành động giữ chân/chăm sóc cụ thể (Ví dụ: Gửi mã coupon 20%, gọi điện tri ân VIP, v.v.)"
        },
        ...
      ]
    `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = safeGetResponseText(response);

    if (!text) throw new Error('Không có phản hồi từ Gemini');

    let cleanJsonStr = text.trim();
    if (cleanJsonStr.startsWith('```')) {
      cleanJsonStr = cleanJsonStr.replace(/^```json\s*/i, '').replace(/```\s*$/, '');
    }
    cleanJsonStr = cleanJsonStr.trim();

    return JSON.parse(cleanJsonStr);
  } catch (error) {
    console.error('Gemini analyzeCustomerSegments Error:', error);
    // Fallback cơ bản
    return customersList.map((c) => {
      const isAtRisk = c.daysSinceLastOrder > 60;
      const isLost = c.daysSinceLastOrder > 120;
      const isVip = c.totalSpent > 10000000;

      let segment: 'VIP' | 'Regular' | 'Loyal' | 'At-Risk' | 'Lost' = 'Regular';
      if (isLost) segment = 'Lost';
      else if (isAtRisk) segment = 'At-Risk';
      else if (isVip) segment = 'VIP';
      else if (c.totalOrders > 3) segment = 'Loyal';

      const prob = isLost ? 90 : isAtRisk ? 65 : isVip ? 10 : 30;

      return {
        customerId: c.id,
        segment,
        churnProbability: prob,
        marketingAction: isVip
          ? 'Chăm sóc đặc biệt, gửi quà tặng sinh nhật.'
          : isAtRisk
            ? 'Gửi email mã giảm giá 15% để kích hoạt lại tài khoản.'
            : 'Gửi thông báo bộ sưu tập sản phẩm mới.',
      };
    });
  }
}

/**
 * AI Tư vấn Size & Phối đồ (Size & Style Recommender).
 */
export async function recommendSizeAndStyle(
  height: number,
  weight: number,
  bodyType: string,
  gender: string,
  productName: string,
  category: string,
  language: string = 'vi'
): Promise<{
  recommendedSize: string;
  confidence: string;
  fitAdvice: string;
  outfitSuggestions: Array<{ item: string; reason: string }>;
}> {
  try {
    const model = (await getGenAI()).getGenerativeModel({ model: DEFAULT_GEMINI_MODEL });

    const isEn = language === 'en';
    const prompt = isEn
      ? `
      You are a professional Stylist and Size Advisor for Nike TOAN Store.
      Please recommend the best size and outfit mix for a customer with the following parameters:
      - Height: ${height} cm
      - Weight: ${weight} kg
      - Body shape: ${bodyType} (e.g. slim, average, athletic, heavy)
      - Gender: ${gender}
      - Product: "${productName}" (Category: ${category})

      Requirements:
      1. Recommend the best size (e.g., S, M, L, XL for apparel; 39, 40, 41, 42, 43 for shoes).
      2. Explain the fit advice and size recommendation in detail (fitAdvice).
      3. Recommend 2-3 matching items (outfitSuggestions) to create a premium Nike outfit.

      Return the result as a valid JSON structure, WITHOUT any markdown blocks or explanations.
      JSON structure:
      {
        "recommendedSize": "Recommended Size (e.g. L or 42)",
        "confidence": "High" or "Medium",
        "fitAdvice": "Detailed sizing fit advice...",
        "outfitSuggestions": [
          { "item": "Matching Item 1 (e.g. Nike Tech Fleece Jogger Pants)", "reason": "Why it matches" },
          { "item": "Matching Item 2 (e.g. Nike Dri-FIT Bucket Hat)", "reason": "Why it matches" }
        ]
      }
      `.trim()
      : `
      Bạn là Stylist chuyên nghiệp và chuyên gia tư vấn chọn size của Nike TOAN Store.
      Hãy tư vấn size và phối đồ cho khách hàng với các thông số sau:
      - Chiều cao: ${height} cm
      - Cân nặng: ${weight} kg
      - Dáng người: ${bodyType} (ví dụ: gầy, thon gọn, cân đối, cơ bắp, mập)
      - Giới tính: ${gender}
      - Sản phẩm đang xem: "${productName}" (Danh mục: ${category})

      Yêu cầu:
      1. Đề xuất Size phù hợp nhất (Ví dụ với Áo/Quần: S, M, L, XL, XXL. Với Giày: 39, 40, 41, 42, 43...).
      2. Giải thích lý do chọn size và lời khuyên trải nghiệm mặc/mang (fitAdvice).
      3. Đề xuất 2-3 món đồ phối kèm (outfitSuggestions) để tạo nên một bộ trang phục (Outfit) đỉnh cao chuẩn Nike.

      Trả về kết quả dưới dạng cấu trúc JSON hợp lệ, KHÔNG bao gồm markdown block hay giải thích bên ngoài.
      Cấu trúc JSON:
      {
        "recommendedSize": "Size đề xuất (ví dụ: L hoặc 42)",
        "confidence": "High" hoặc "Medium",
        "fitAdvice": "Lời khuyên mặc vừa vặn hay thoải mái...",
        "outfitSuggestions": [
          { "item": "Tên món đồ phối kèm 1 (ví dụ: Quần Jogger Nike Tech Fleece)", "reason": "Lý do hợp tông" },
          { "item": "Tên món đồ phối kèm 2 (ví dụ: Mũ Bucket Nike Dri-FIT)", "reason": "Lý do hợp tông" }
        ]
      }
      `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = safeGetResponseText(response);

    if (!text) throw new Error('Không có phản hồi từ Gemini');

    let cleanJsonStr = text.trim();
    if (cleanJsonStr.startsWith('```')) {
      cleanJsonStr = cleanJsonStr.replace(/^```json\s*/i, '').replace(/```\s*$/, '');
    }
    cleanJsonStr = cleanJsonStr.trim();

    return JSON.parse(cleanJsonStr);
  } catch (error) {
    console.error('Gemini recommendSizeAndStyle Error:', error);
    // Fallback logic
    let size = 'M';
    if (category.toLowerCase().includes('giày') || category.toLowerCase().includes('shoes')) {
      size = height > 175 ? '42' : '40';
    } else {
      if (weight < 55) size = 'S';
      else if (weight < 68) size = 'M';
      else if (weight < 78) size = 'L';
      else size = 'XL';
    }

    return {
      recommendedSize: size,
      confidence: 'Medium',
      fitAdvice: `Dựa trên chiều cao ${height}cm và cân nặng ${weight}kg, size ${size} sẽ mang lại cảm giác thoải mái nhất cho bạn.`,
      outfitSuggestions: [
        {
          item: 'Quần Jogger Nike Sportswear',
          reason: 'Tạo phong cách thể thao năng động chuẩn sành điệu.',
        },
        { item: 'Nón Nike Dri-FIT Heritage', reason: 'Hoàn thiện outfit streetwear cá tính.' },
      ],
    };
  }
}
