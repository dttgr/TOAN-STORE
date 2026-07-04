import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { contactMessages } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';

/**
 * API Cập nhật trạng thái của tin nhắn liên hệ (Ví dụ: Mark as read, In progress, Resolved).
 * Bảo mật: Chỉ dành cho Admin.
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:contact');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền cập nhật yêu cầu liên hệ');
    }
    const { id: idStr } = await params;
    const id = parseInt(idStr);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return ResponseWrapper.error('ID yêu cầu liên hệ không hợp lệ', 400);
    }

    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }
    const { status } = body;

    if (!status) {
      return ResponseWrapper.error('Thiếu trạng thái cập nhật', 400);
    }

    const allowedStatuses = ['new', 'read', 'replied', 'in_progress', 'resolved', 'closed'];
    if (!allowedStatuses.includes(status)) {
      return ResponseWrapper.error('Trạng thái yêu cầu liên hệ không hợp lệ', 400);
    }

    const [oldContact] = await db
      .select()
      .from(contactMessages)
      .where(eq(contactMessages.id, id))
      .limit(1);

    if (!oldContact) {
      return ResponseWrapper.notFound('Không tìm thấy tin nhắn liên hệ');
    }

    const [result] = await db
      .update(contactMessages)
      .set({ status, updatedAt: new Date() })
      .where(eq(contactMessages.id, id));

    if (result.affectedRows === 0) {
      return ResponseWrapper.notFound('Không tìm thấy tin nhắn liên hệ');
    }

    await logAdminAction(
      admin.userId,
      'UPDATE_CONTACT_REQUEST',
      'contact_messages',
      id,
      oldContact,
      { status },
      request
    );

    return ResponseWrapper.success(null, 'Cập nhật trạng thái tin nhắn thành công');
  } catch (error) {
    console.error('Error updating contact:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission('delete:contact');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xóa yêu cầu liên hệ');
    }

    const { id: idStr } = await params;
    const id = parseInt(idStr);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return ResponseWrapper.error('ID yêu cầu liên hệ không hợp lệ', 400);
    }

    const [oldContact] = await db
      .select()
      .from(contactMessages)
      .where(eq(contactMessages.id, id))
      .limit(1);

    if (!oldContact) {
      return ResponseWrapper.notFound('Không tìm thấy tin nhắn liên hệ');
    }

    const [result] = await db.delete(contactMessages).where(eq(contactMessages.id, id));

    if (result.affectedRows === 0) {
      return ResponseWrapper.notFound('Không tìm thấy tin nhắn liên hệ');
    }

    await logAdminAction(
      admin.userId,
      'DELETE_CONTACT_REQUEST',
      'contact_messages',
      id,
      oldContact,
      { deleted: true },
      request
    );

    return ResponseWrapper.success(null, 'Đã xóa yêu cầu liên hệ');
  } catch (error) {
    console.error('Error deleting contact:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}
