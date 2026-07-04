import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { externalApiKeys } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';
import crypto from 'crypto';
import { hashApiKey } from '@/lib/auth/external-api-auth';

/**
 * POST: Tạo mới một API Key cho bên thứ ba
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:api_keys');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền quản lý API Keys');

    const body = await request.json();
    const { name, scopes, expiresAt } = body;

    if (!name || name.trim().length === 0) {
      return ResponseWrapper.error('Tên API Key không được để trống', 400);
    }

    if (!Array.isArray(scopes) || scopes.length === 0) {
      return ResponseWrapper.error('Vui lòng chọn ít nhất một quyền truy cập (scope)', 400);
    }

    // 1. Sinh API Key ngẫu nhiên bảo mật cao
    const randomBuffer = crypto.randomBytes(24);
    const keySuffix = randomBuffer.toString('hex'); // 48 ký tự hex
    const prefix = 'ts_';
    const rawApiKey = `${prefix}${keySuffix}`;

    // 2. Hash SHA-256 của key để lưu DB
    const hashedKey = hashApiKey(rawApiKey);

    // 3. Chuẩn bị ngày hết hạn
    const expiryDate = expiresAt ? new Date(expiresAt) : null;

    // 4. Lưu DB
    const [insertResult] = await db.insert(externalApiKeys).values({
      name: name.trim(),
      prefix: `${prefix}${keySuffix.substring(0, 6)}...`, // Lưu prefix tượng trưng để hiển thị
      hashedKey,
      scopes,
      status: 'active',
      expiresAt: expiryDate,
    });

    const newKeyId = insertResult.insertId;

    // 5. Ghi log hoạt động của admin
    await logAdminAction(
      admin.userId,
      'CREATE_EXTERNAL_API_KEY',
      'external_api_keys',
      newKeyId,
      null,
      { name, scopes, expiresAt: expiryDate },
      request
    );

    // Trả về plain-text key duy nhất lần này
    return ResponseWrapper.success(
      {
        id: newKeyId,
        name,
        apiKey: rawApiKey, // CHỈ hiển thị duy nhất một lần tại đây
        scopes,
        expiresAt: expiryDate,
      },
      'Khởi tạo API Key thành công'
    );
  } catch (error) {
    console.error('[External Keys POST] Error:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

/**
 * DELETE: Thu hồi (Vô hiệu hóa) hoặc Xóa hẳn API Key đối tác
 */
export async function DELETE(request: NextRequest) {
  try {
    const admin = await requirePermission('write:api_keys');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền quản lý API Keys');

    const { searchParams } = new URL(request.url);
    const idStr = searchParams.get('id');

    if (!idStr) {
      return ResponseWrapper.error('Thiếu mã ID cần thu hồi', 400);
    }

    const id = parseInt(idStr);

    const [existing] = await db
      .select()
      .from(externalApiKeys)
      .where(eq(externalApiKeys.id, id))
      .limit(1);

    if (!existing) {
      return ResponseWrapper.error('Không tìm thấy API Key', 404);
    }

    // Đổi trạng thái sang 'revoked' (thu hồi)
    await db.update(externalApiKeys).set({ status: 'revoked' }).where(eq(externalApiKeys.id, id));

    // Ghi log hoạt động
    await logAdminAction(
      admin.userId,
      'REVOKE_EXTERNAL_API_KEY',
      'external_api_keys',
      id,
      { name: existing.name, status: existing.status },
      { status: 'revoked' },
      request
    );

    return ResponseWrapper.success(null, 'Đã thu hồi API Key thành công');
  } catch (error) {
    console.error('[External Keys DELETE] Error:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
