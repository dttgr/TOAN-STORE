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

    return ResponseWrapper.success(null, 'Đã cập nhật yêu cầu dữ liệu');
  } catch (error) {
    console.error('Error updating data request:', error);
    return ResponseWrapper.serverError('Không thể cập nhật yêu cầu dữ liệu', error);
  }
}
