import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { cookieConsents } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';

/**
 * API Quản lý Đồng ý Cookie GDPR Khách vãng lai & Người dùng
 * Lưu và đồng bộ trạng thái đồng ý Cookie (Necessary, Analytics, Marketing) vào bảng cookieConsents
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { sessionId, consents } = body;

    if (!sessionId || !consents) {
      return ResponseWrapper.error('Thiếu thông tin sessionId hoặc consents', 400);
    }

    // Upsert cookie consent record
    const existing = await db
      .select({ id: cookieConsents.id })
      .from(cookieConsents)
      .where(eq(cookieConsents.sessionId, sessionId))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(cookieConsents)
        .set({
          consents,
          updatedAt: new Date(),
        })
        .where(eq(cookieConsents.id, existing[0].id));
    } else {
      await db.insert(cookieConsents).values({
        sessionId,
        consents,
      });
    }

    return ResponseWrapper.success({ sessionId, consents }, 'Lưu tùy chọn Cookie thành công');
  } catch (error) {
    console.error('[COOKIE_CONSENT_POST] Error:', error);
    return ResponseWrapper.serverError('Lỗi khi lưu tùy chọn Cookie', error);
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return ResponseWrapper.error('Thiếu tham số sessionId', 400);
    }

    const [record] = await db
      .select()
      .from(cookieConsents)
      .where(eq(cookieConsents.sessionId, sessionId))
      .limit(1);

    if (!record) {
      return ResponseWrapper.success(null, 'Chưa có cấu hình Cookie cho phiên này');
    }

    return ResponseWrapper.success(record, 'Lấy tùy chọn Cookie thành công');
  } catch (error) {
    console.error('[COOKIE_CONSENT_GET] Error:', error);
    return ResponseWrapper.serverError('Lỗi khi lấy tùy chọn Cookie', error);
  }
}
