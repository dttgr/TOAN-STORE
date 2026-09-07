import { NextRequest } from 'next/server';
import { getGenAI, DEFAULT_GEMINI_MODEL } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { text, targetLang = 'vi' } = await req.json();

    if (!text || typeof text !== 'string') {
      return ResponseWrapper.badRequest('Missing text to translate');
    }

    // Don't translate if text is very short or empty
    if (text.trim().length < 5) {
      return ResponseWrapper.success({ translatedText: text, fromLang: 'unknown' });
    }

    const genAI = await getGenAI();
    const model = genAI.getGenerativeModel({ model: DEFAULT_GEMINI_MODEL || 'gemini-3.6-flash' });

    const targetLangName = targetLang === 'vi' ? 'Vietnamese' : 'English';

    const prompt = `Translate the following customer review text to ${targetLangName}. 
Return ONLY the translated text, no explanations or extra text.
If the text is already in ${targetLangName}, return it as-is.

Text to translate:
"${text}"`;

    const result = await model.generateContent(prompt);
    const translatedText = result.response
      .text()
      .trim()
      .replace(/^["']|["']$/g, '');

    return ResponseWrapper.success({
      translatedText,
      originalText: text,
      targetLang,
    });
  } catch (error: any) {
    console.error('[TRANSLATE_REVIEW] Error:', error);
    return ResponseWrapper.serverError('Failed to translate review');
  }
}
