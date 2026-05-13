import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { adminUsers } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import bcrypt from 'bcrypt';

/**
 * API Lấy và cập nhật thông tin cá nhân của nhân viên đang đăng nhập.
 * Cho phép đổi tên, mật khẩu và quản lý thông tin cơ bản.
 */
export async function GET() {
  try {
    const session = await checkAdminAuth();
    if (!session) return ResponseWrapper.unauthorized();

    const [admin] = await db
      .select({
        id: adminUsers.id,
        username: adminUsers.username,
        email: adminUsers.email,
        fullName: adminUsers.fullName,
        twoFactorEnabled: adminUsers.twoFactorEnabled,
        twoFactorType: adminUsers.twoFactorType,
      })
      .from(adminUsers)
      .where(eq(adminUsers.id, session.userId))
      .limit(1);

    return ResponseWrapper.success(admin);
  } catch (error) {
    return ResponseWrapper.serverError('Internal Server Error');
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await checkAdminAuth();
    if (!session) return ResponseWrapper.unauthorized();

    const body = await request.json();
    const { fullName, password, currentPassword } = body;

    // 1. Nếu muốn đổi mật khẩu, phải xác minh mật khẩu hiện tại
    if (password) {
      if (!currentPassword) {
        return ResponseWrapper.error('Vui lòng nhập mật khẩu hiện tại để thay đổi bảo mật', 400);
      }

      const [admin] = await db
        .select({ passwordHash: adminUsers.password })
        .from(adminUsers)
        .where(eq(adminUsers.id, session.userId))
        .limit(1);

      if (!admin.passwordHash) {
        return ResponseWrapper.error('Tài khoản không có mật khẩu. Vui lòng liên hệ Admin.', 400);
      }

      const isMatch = await bcrypt.compare(currentPassword, admin.passwordHash as string);
      if (!isMatch) {
        return ResponseWrapper.error('Mật khẩu hiện tại không chính xác', 400);
      }
    }

    const updates: any = {};
    if (fullName) updates.fullName = fullName;
    if (password) {
      updates.password = await bcrypt.hash(password, 10);
      // Khi đổi mật khẩu, nên update token version (nếu có dùng logic này cho Admin)
      // Hiện tại schema admin_users chưa có token_version, có thể bổ sung sau
    }

    if (Object.keys(updates).length === 0) {
      return ResponseWrapper.error('Không có gì để cập nhật', 400);
    }

    await db.update(adminUsers).set(updates).where(eq(adminUsers.id, session.userId));

    return ResponseWrapper.success(null, 'Cập nhật thông tin thành công');
  } catch (error) {
    console.error('Update Profile Error:', error);
    return ResponseWrapper.serverError('Internal Server Error');
  }
}
