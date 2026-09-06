import { NextRequest } from 'next/server';
import nodemailer from 'nodemailer';
import { db } from '@/lib/db/drizzle';
import { siteSettings } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

const SMTP_KEYS = ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from'];

/**
 * POST - Gửi email thử nghiệm kết nối SMTP Server.
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thực hiện kiểm tra SMTP');

    const body = await request.json();
    const { toEmail, smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from } = body;

    if (!toEmail || typeof toEmail !== 'string' || !toEmail.includes('@')) {
      return ResponseWrapper.error('Vui lòng nhập địa chỉ email nhận thư thử nghiệm hợp lệ', 400);
    }

    // 1. Lấy cấu hình từ DB để fallback nếu các trường không được truyền từ client
    const dbSettings = await db
      .select({ key: siteSettings.key, value: siteSettings.value })
      .from(siteSettings)
      .where(inArray(siteSettings.key, SMTP_KEYS));

    const dbMap: Record<string, string> = {};
    dbSettings.forEach((s) => {
      dbMap[s.key] = typeof s.value === 'string' ? s.value : String(s.value || '');
    });

    const host =
      smtp_host ||
      dbMap['smtp_host'] ||
      process.env.SMTP_HOST ||
      process.env.SPRING_MAIL_HOST ||
      'smtp.gmail.com';
    const port = parseInt(
      smtp_port ||
        dbMap['smtp_port'] ||
        process.env.SMTP_PORT ||
        process.env.SPRING_MAIL_PORT ||
        '587'
    );
    const user =
      smtp_user || dbMap['smtp_user'] || process.env.SMTP_USER || process.env.MAIL_USERNAME || '';

    let pass = smtp_pass;
    if (!pass || pass.includes('•••')) {
      pass = dbMap['smtp_pass'] || process.env.SMTP_PASS || process.env.MAIL_PASSWORD || '';
    }

    const from =
      smtp_from ||
      dbMap['smtp_from'] ||
      process.env.SMTP_FROM ||
      `"TOAN Store" <${user || 'no-reply@toanstore.com'}>`;

    if (!user || !pass) {
      return ResponseWrapper.error(
        'Chưa có thông tin tài khoản hoặc mật khẩu SMTP để gửi thử nghiệm',
        400
      );
    }

    // 2. Tạo Transporter
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });

    // 3. Gửi email test
    const now = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
    const testHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e4e4e7; rounded: 16px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #09090b; font-size: 24px; font-weight: 800; margin: 0;">TOAN STORE</h1>
          <p style="color: #71717a; font-size: 13px; margin: 4px 0 0 0;">Kiểm Tra Kết Nối SMTP Server</p>
        </div>
        <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; padding: 16px; border-radius: 12px; margin-bottom: 20px;">
          <p style="color: #065f46; font-size: 15px; font-weight: bold; margin: 0 0 8px 0;">🎉 Kết Nối SMTP Thành Công!</p>
          <p style="color: #047857; font-size: 13px; margin: 0;">Hệ thống email của bạn đã được kết nối và xác thực thành công với máy chủ gửi thư.</p>
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px;">
          <tr style="border-bottom: 1px solid #f4f4f5;">
            <td style="padding: 8px 0; color: #71717a; font-weight: bold;">SMTP Host:</td>
            <td style="padding: 8px 0; color: #18181b; text-align: right;">${host}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f4f4f5;">
            <td style="padding: 8px 0; color: #71717a; font-weight: bold;">SMTP Port:</td>
            <td style="padding: 8px 0; color: #18181b; text-align: right;">${port}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f4f4f5;">
            <td style="padding: 8px 0; color: #71717a; font-weight: bold;">Tài khoản gửi:</td>
            <td style="padding: 8px 0; color: #18181b; text-align: right;">${user}</td>
          </tr>
          <tr style="border-bottom: 1px solid #f4f4f5;">
            <td style="padding: 8px 0; color: #71717a; font-weight: bold;">Thời gian gửi:</td>
            <td style="padding: 8px 0; color: #18181b; text-align: right;">${now}</td>
          </tr>
        </table>
        <div style="font-size: 11px; color: #a1a1aa; text-align: center; border-top: 1px solid #f4f4f5; padding-top: 16px;">
          Email tự động được gửi từ Trang quản trị TOAN Store.
        </div>
      </div>
    `;

    await transporter.sendMail({
      from,
      to: toEmail,
      subject: `[Test] Kiểm tra kết nối SMTP thành công - TOAN Store (${now})`,
      html: testHtml,
    });

    return ResponseWrapper.success(null, `Đã gửi email thử nghiệm thành công tới ${toEmail}`);
  } catch (error: any) {
    console.error('SMTP test error:', error);
    let detailedMsg = error.message || 'Không thể kết nối đến máy chủ SMTP';
    if (detailedMsg.includes('Invalid login') || detailedMsg.includes('535-5.7.8')) {
      detailedMsg =
        'Sai thông tin đăng nhập hoặc mật khẩu ứng dụng Gmail (App Password) chưa chính xác.';
    }
    return ResponseWrapper.serverError(`Gửi email thất bại: ${detailedMsg}`, error);
  }
}
