import { NextRequest } from 'next/server';
import { getCustomerNotes, addCustomerNote } from '@/lib/db/repositories/user';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

/**
 * API Quản lý ghi chú khách hàng (Customer Notes) - Admin.
 * Chức năng:
 * - GET: Lấy danh sách ghi chú nội bộ về một khách hàng cụ thể.
 * - POST: Thêm ghi chú mới của quản trị viên cho khách hàng.
 * Bảo mật: Yêu cầu quyền Admin.
 */

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const admin = await requirePermission('read:users');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem ghi chú khách hàng');
    }

    const { userId: userIdStr } = await params;
    const userId = parseInt(userIdStr);
    if (isNaN(userId)) {
      return ResponseWrapper.error('ID người dùng không hợp lệ', 400);
    }

    const notesData = await getCustomerNotes(userId);

    await logAdminAction(admin.userId, 'VIEW_CUSTOMER_NOTES', 'users', userId, null, null, request);

    return ResponseWrapper.success(notesData);
  } catch (error) {
    console.error('Get customer notes error:', error);
    return ResponseWrapper.serverError('Lỗi server khi tải ghi chú khách hàng', error);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const admin = await requirePermission('write:users');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền thêm ghi chú khách hàng');
    }

    const { userId: userIdStr } = await params;
    const userId = parseInt(userIdStr);
    if (isNaN(userId)) {
      return ResponseWrapper.error('ID người dùng không hợp lệ', 400);
    }

    const body = await request.json();
    const { note } = body;

    if (!note) {
      return ResponseWrapper.error('Nội dung ghi chú là bắt buộc', 400);
    }

    await addCustomerNote({
      userId,
      adminId: admin.userId,
      note,
    });

    await logAdminAction(
      admin.userId,
      'CREATE_CUSTOMER_NOTE',
      'users',
      userId,
      null,
      { note },
      request
    );

    return ResponseWrapper.success(null, 'Đã lưu ghi chú khách hàng thành công');
  } catch (error) {
    console.error('Add customer note error:', error);
    return ResponseWrapper.serverError('Lỗi server khi lưu ghi chú', error);
  }
}
