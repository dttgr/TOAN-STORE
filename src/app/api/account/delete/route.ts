import { NextRequest, NextResponse } from 'next/server';
import { AUTH_TOKEN, REFRESH_TOKEN, verifyAuth } from '@/lib/auth/auth';
import { deleteUser } from '@/lib/db/repositories/user';
import { consumePasswordConfirmation } from '@/lib/auth/password-confirmation';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * API Xóa tài khoản (Account Deletion).
 * Thực hiện:
 * 1. Soft Delete: Đánh dấu tài khoản là đã xóa thay vì xóa cứng dòng dữ liệu.
 * 2. Clear Auth Cookies: Xóa Access & Refresh Tokens ở trình duyệt để đăng xuất ngay lập tức.
 */
async function deleteAccountHandler(request: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const userId = Number(session.userId);
    const hasRecentPasswordConfirmation = await consumePasswordConfirmation(
      userId,
      Number(session.tv)
    );

    if (!hasRecentPasswordConfirmation) {
      return NextResponse.json(
        {
          success: false,
          message: 'Vui lòng xác thực mật khẩu trước khi xóa tài khoản.',
        },
        { status: 403 }
      );
    }

    // Soft delete the user
    await deleteUser(userId);

    // Create response and clear authentication cookies
    const response = NextResponse.json({
      success: true,
      message: 'Tài khoản của bạn đã được xóa vĩnh viễn.',
    });

    // Clear auth cookies
    response.cookies.delete(AUTH_TOKEN);
    response.cookies.delete(REFRESH_TOKEN);
    response.cookies.delete('accessToken');
    response.cookies.delete('refreshToken');

    return response;
  } catch (error: any) {
    console.error('Error deleting account:', error);
    return NextResponse.json({ message: 'Có lỗi xảy ra khi xóa tài khoản' }, { status: 500 });
  }
}

export const DELETE = withRateLimit(deleteAccountHandler, {
  tag: 'auth_account_delete',
  limit: 5,
  windowMs: 60 * 60 * 1000,
});
