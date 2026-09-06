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
      { status, replyMessage: body.replyMessage },
      request
    );

    // Send Email to customer
    const replyMessage = body.replyMessage || body.reply || body.notes;
    if (oldContact.email && (replyMessage || status === 'replied' || status === 'resolved')) {
      try {
        const { sendEmail, wrapEmailHtml, getDynamicEmailContent } =
          await import('@/lib/mail/mail');
        const defaultSub = `[TOAN STORE] Phản hồi liên hệ: "${oldContact.subject || 'Yêu cầu hỗ trợ'}"`;
        const defaultBody = `
          <div style="font-family: Arial, sans-serif; padding: 10px; color: #18181b;">
            <h2 style="color: #000; font-size: 18px;">Phản hồi Yêu cầu Liên hệ</h2>
            <p>Xin chào <strong>${oldContact.name || oldContact.email}</strong>,</p>
            <p>Đội ngũ Chăm sóc Khách hàng TOAN STORE đã tiếp nhận và phản hồi câu hỏi của bạn về chủ đề <strong>"${oldContact.subject || 'Hỗ trợ khách hàng'}"</strong>:</p>

            <div style="background: #f4f4f5; padding: 16px; border-radius: 12px; margin: 16px 0; border: 1px solid #e4e4e7;">
              <p style="margin: 0 0 8px 0; font-size: 13px; color: #71717a;"><strong>Tin nhắn của bạn:</strong></p>
              <p style="margin: 0 0 12px 0; font-size: 14px; font-style: italic; color: #3f3f46;">"${oldContact.message}"</p>
              <hr style="border: 0; border-top: 1px dashed #d4d4d8; margin: 12px 0;" />
              <p style="margin: 0 0 6px 0; font-size: 13px; color: #059669; font-weight: bold;"><strong>Phản hồi từ TOAN STORE:</strong></p>
              <p style="margin: 0; font-size: 14px; color: #18181b;">${replyMessage || 'Yêu cầu của bạn đã được xử lý và giải quyết hoàn tất.'}</p>
            </div>

            <p style="font-size: 13px; color: #52525b;">Nếu bạn cần thêm thông tin, vui lòng phản hồi trực tiếp email này.</p>
            <p style="color: #71717a; font-size: 12px; margin-top: 24px;">Trân trọng,<br/>Bộ phận Chăm sóc Khách hàng - TOAN STORE</p>
          </div>
        `;

        const { subject: customSub, bodyHtml: customBody } = await getDynamicEmailContent(
          'contact_reply',
          defaultSub,
          defaultBody,
          {
            customer_name: oldContact.name || oldContact.email,
            contact_subject: oldContact.subject || 'Hỗ trợ khách hàng',
            customer_message: oldContact.message || '',
            reply_message: replyMessage || 'Yêu cầu của bạn đã được giải quyết.',
          }
        );

        await sendEmail({
          to: oldContact.email,
          subject: customSub,
          html: wrapEmailHtml('Phản hồi Liên hệ Khách hàng', 'user', customBody),
        }).catch((err) => console.error('Contact reply email send error:', err));
      } catch (emailErr) {
        console.error('Error sending contact reply email:', emailErr);
      }
    }

    return ResponseWrapper.success(
      null,
      'Cập nhật trạng thái và đã bắn Email phản hồi cho khách hàng'
    );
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
