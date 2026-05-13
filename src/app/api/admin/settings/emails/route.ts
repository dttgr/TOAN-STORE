import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { emailTemplates } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';
import { eq, asc } from 'drizzle-orm';

/**
 * API Quản lý danh sách mẫu Email hệ thống.
 */
export async function GET() {
  try {
    const admin = await checkAdminAuth();
    if (!admin) return ResponseWrapper.unauthorized();

    const templates = await db.select().from(emailTemplates).orderBy(asc(emailTemplates.name));

    return ResponseWrapper.success(templates);
  } catch (error) {
    console.error('Fetch Email Templates Error:', error);
    return ResponseWrapper.serverError();
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await checkAdminAuth();
    if (!admin || admin.role !== 'super_admin') {
      return ResponseWrapper.forbidden();
    }

    const body = await request.json();
    const { id, subject, htmlBody } = body;

    if (!id) return ResponseWrapper.error('ID là bắt buộc', 400);

    await db
      .update(emailTemplates)
      .set({
        ...(subject && { subject }),
        ...(htmlBody && { htmlBody }),
      })
      .where(eq(emailTemplates.id, id));

    return ResponseWrapper.success(null, 'Đã cập nhật mẫu email thành công');
  } catch (error) {
    console.error('Update Email Template Error:', error);
    return ResponseWrapper.serverError();
  }
}

/**
 * Endpoint Seed dữ liệu mẫu email (Dùng một lần).
 */
export async function POST() {
  try {
    const admin = await checkAdminAuth();
    if (!admin || admin.role !== 'super_admin') return ResponseWrapper.forbidden();

    const defaults = [
      {
        name: 'Xác nhận đơn hàng',
        slug: 'order_confirmation',
        subject: 'Cám ơn bạn đã đặt hàng tại TOAN Store - Mã đơn: {{order_number}}',
        htmlBody:
          '<h1>Chào {{customer_name}},</h1><p>Đơn hàng của bạn đã được tiếp nhận và đang được xử lý.</p><p>Tổng tiền: {{order_total}}</p>',
        variables: 'customer_name, order_number, order_total',
        description: 'Gửi ngay khi khách hàng đặt hàng thành công.',
      },
      {
        name: 'Khôi phục mật khẩu',
        slug: 'password_reset',
        subject: 'Yêu cầu thay đổi mật khẩu tại TOAN Store',
        htmlBody:
          '<p>Bạn nhận được email này vì có yêu cầu đổi mật khẩu. Vui lòng click vào link: <a href="{{reset_link}}">Đổi mật khẩu</a></p>',
        variables: 'reset_link',
        description: 'Gửi khi khách hàng sử dụng tính năng "Quên mật khẩu".',
      },
      {
        name: 'Chào mừng thành viên mới',
        slug: 'welcome_email',
        subject: 'Chào mừng bạn đến với đại gia đình TOAN Store!',
        htmlBody:
          '<h1>Chào mừng {{customer_name}}!</h1><p>Cám ơn bạn đã đăng ký tài khoản. Hãy bắt đầu mua sắm ngay!</p>',
        variables: 'customer_name',
        description: 'Gửi ngay khi khách hàng đăng ký tài khoản thành công.',
      },
    ];

    for (const d of defaults) {
      try {
        await db.insert(emailTemplates).values(d);
      } catch (e) {
        // Skip duplicates
      }
    }

    return ResponseWrapper.success(null, 'Đã khởi tạo các mẫu email mặc định');
  } catch (error) {
    return ResponseWrapper.serverError();
  }
}
