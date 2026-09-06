import { NextRequest } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { dataRequests } from '@/lib/db/schema';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { stripHtmlTags } from '@/lib/security/sanitize';

const REQUEST_STATUSES = ['pending', 'processing', 'completed', 'rejected'] as const;
type DataRequestStatus = (typeof REQUEST_STATUSES)[number];

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:data_requests');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền cập nhật yêu cầu dữ liệu cá nhân');
    }

    const { id: idStr } = await params;
    const id = parseInt(idStr);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return ResponseWrapper.badRequest('ID yêu cầu dữ liệu không hợp lệ');
    }

    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    const status = body.status;
    const adminNotes = body.adminNotes ?? body.admin_notes;
    const updates: Partial<typeof dataRequests.$inferInsert> = {};
    const newValues: Record<string, unknown> = {};

    const [oldRequest] = await db
      .select()
      .from(dataRequests)
      .where(eq(dataRequests.id, id))
      .limit(1);

    if (!oldRequest) {
      return ResponseWrapper.notFound('Không tìm thấy yêu cầu dữ liệu');
    }

    if (status !== undefined) {
      if (!REQUEST_STATUSES.includes(status)) {
        return ResponseWrapper.badRequest('Trạng thái yêu cầu dữ liệu không hợp lệ');
      }

      // Terminal state check: completed or rejected cannot change status
      if (
        (oldRequest.status === 'completed' || oldRequest.status === 'rejected') &&
        status !== oldRequest.status
      ) {
        return ResponseWrapper.badRequest(
          `Yêu cầu đã ${oldRequest.status === 'completed' ? 'Hoàn tất' : 'bị Từ chối'}, không thể chuyển về trạng thái khác`
        );
      }

      updates.status = status as DataRequestStatus;
      updates.completedAt = ['completed', 'rejected'].includes(status) ? new Date() : null;
      newValues.status = status;
      newValues.completedAt = updates.completedAt;
    }

    if (adminNotes !== undefined) {
      const cleanNotes =
        typeof adminNotes === 'string' ? stripHtmlTags(adminNotes).slice(0, 2000) : '';
      updates.adminNotes = cleanNotes || null;
      newValues.adminNotes = updates.adminNotes;
    }

    if (Object.keys(updates).length === 0) {
      return ResponseWrapper.badRequest('Không có dữ liệu cập nhật');
    }

    updates.updatedAt = new Date();

    const [result] = await db.update(dataRequests).set(updates).where(eq(dataRequests.id, id));

    if ((result as any).affectedRows === 0) {
      return ResponseWrapper.notFound('Không tìm thấy yêu cầu dữ liệu');
    }

    await logAdminAction(
      admin.userId,
      'UPDATE_DATA_REQUEST',
      'data_requests',
      id,
      oldRequest,
      newValues,
      request
    );

    // Send Email notification to customer
    try {
      const { users } = await import('@/lib/db/schema');
      const [user] = await db
        .select({ email: users.email, fullName: users.fullName })
        .from(users)
        .where(eq(users.id, oldRequest.userId))
        .limit(1);
      if (user && user.email) {
        const { sendEmail, wrapEmailHtml, getDynamicEmailContent } =
          await import('@/lib/mail/mail');
        const finalStatus = status || oldRequest.status;
        const statusText =
          finalStatus === 'completed'
            ? 'Đã được hoàn tất'
            : finalStatus === 'rejected'
              ? 'Đã bị từ chối'
              : 'Đang trong quá trình xử lý';
        const typeText =
          oldRequest.requestType === 'delete' ? 'Xóa dữ liệu cá nhân' : 'Chỉnh sửa dữ liệu cá nhân';
        const notesText = adminNotes || oldRequest.adminNotes || '';

        const defaultSub = `[TOAN STORE] Thông báo Yêu cầu Dữ liệu Cá nhân - ${statusText}`;
        const defaultBody = `
          <div style="font-family: Arial, sans-serif; padding: 10px; color: #18181b;">
            <h2 style="color: #000; font-size: 18px;">Cập nhật Yêu cầu Dữ liệu Cá nhân</h2>
            <p>Xin chào <strong>${user.fullName || user.email}</strong>,</p>
            <p>Yêu cầu <strong>"${typeText}"</strong> của bạn tại TOAN STORE đã được quản trị viên xử lý và cập nhật:</p>
            <div style="background: #f4f4f5; padding: 16px; border-radius: 12px; margin: 16px 0; border: 1px solid #e4e4e7;">
              <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Trạng thái xử lý:</strong> <span style="color: #059669; font-weight: bold;">${statusText}</span></p>
              ${notesText ? `<p style="margin: 0; font-size: 14px;"><strong>Ghi chú từ Quản trị viên:</strong> ${notesText}</p>` : ''}
            </div>
            <p style="font-size: 13px; color: #52525b;">Nếu bạn có bất kỳ câu hỏi nào khác, vui lòng phản hồi email này để được Hỗ trợ.</p>
            <p style="color: #71717a; font-size: 12px; margin-top: 24px;">Trân trọng,<br/>Đội ngũ Bảo mật Dữ liệu - TOAN STORE</p>
          </div>
        `;

        const { subject: customSub, bodyHtml: customBody } = await getDynamicEmailContent(
          'data_request_update',
          defaultSub,
          defaultBody,
          {
            customer_name: user.fullName || user.email,
            request_type: typeText,
            request_status: statusText,
            admin_notes: notesText,
          }
        );

        await sendEmail({
          to: user.email,
          subject: customSub,
          html: wrapEmailHtml('Cập nhật Yêu cầu Dữ liệu Cá nhân', 'lock', customBody),
        }).catch((err) => console.error('Data request notification email send error:', err));
      }
    } catch (emailErr) {
      console.error('Error in email sending block:', emailErr);
    }

    return ResponseWrapper.success(
      null,
      'Đã cập nhật yêu cầu dữ liệu và tự động gửi Email thông báo'
    );
  } catch (error) {
    console.error('Error updating data request:', error);
    return ResponseWrapper.serverError('Không thể cập nhật yêu cầu dữ liệu', error);
  }
}
