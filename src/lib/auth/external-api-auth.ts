import { db } from '@/lib/db/drizzle';
import { externalApiKeys } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import crypto from 'crypto';

export interface ExternalAuthResult {
  success: boolean;
  error?: string;
  scopes?: string[];
  keyName?: string;
}

/**
 * Tạo hash SHA-256 của API Key để đối chiếu trong Database
 */
export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

/**
 * Xác thực API Key tích hợp từ header X-API-Key
 *
 * @param req Đối tượng Request/NextRequest
 * @param requiredScope Quyền (scope) yêu cầu để truy cập API route này
 */
export async function validateExternalApiKey(
  req: Request,
  requiredScope?: string
): Promise<ExternalAuthResult> {
  const apiKey = req.headers.get('X-API-Key') || req.headers.get('x-api-key');
  if (!apiKey) {
    return { success: false, error: 'X-API-Key header is missing' };
  }

  const hashedKey = hashApiKey(apiKey);

  try {
    const [row] = await db
      .select({
        id: externalApiKeys.id,
        name: externalApiKeys.name,
        scopes: externalApiKeys.scopes,
        status: externalApiKeys.status,
        expiresAt: externalApiKeys.expiresAt,
      })
      .from(externalApiKeys)
      .where(and(eq(externalApiKeys.hashedKey, hashedKey), eq(externalApiKeys.status, 'active')))
      .limit(1);

    if (!row) {
      return { success: false, error: 'Invalid API key' };
    }

    // Kiểm tra hết hạn
    if (row.expiresAt && new Date(row.expiresAt) < new Date()) {
      return { success: false, error: 'API key has expired' };
    }

    // Kiểm tra scopes
    const scopes = (row.scopes as string[]) || [];

    if (
      requiredScope &&
      !scopes.includes(requiredScope) &&
      !scopes.includes('admin') &&
      !scopes.includes('*')
    ) {
      return { success: false, error: `Forbidden: missing scope ${requiredScope}` };
    }

    // Cập nhật thời gian sử dụng cuối cùng (không chặn luồng xử lý chính)
    db.update(externalApiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(externalApiKeys.id, row.id))
      .catch((err) => console.error('[external-api-auth] Lỗi cập nhật lastUsedAt:', err));

    return {
      success: true,
      scopes,
      keyName: row.name,
    };
  } catch (error) {
    console.error('[external-api-auth] Lỗi xác thực API Key:', error);
    return { success: false, error: 'Internal server error validating API key' };
  }
}
