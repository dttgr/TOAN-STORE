import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { getSubscriptions, getActiveSubscriptionEmails } from '@/lib/db/repositories/newsletter';
import { sendEmail, wrapEmailHtml } from '@/lib/mail/mail';
import { newsletterCampaigns } from '@/lib/db/schema';
import { db } from '@/lib/db/drizzle';
import { desc, eq } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logger } from '@/lib/utils/logger';

/**
 * API Quản lý Newsletter & Gửi Email hàng loạt.
 * Chức năng:
 * - GET: Liệt kê danh sách người đăng ký nhận tin (Paginated).
 * - POST: Gửi Email Broadcast đến toàn bộ danh sách đăng ký đang hoạt động.
 * Bảo mật: Chỉ dành cho Admin.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission('read:newsletter');
    if (!auth) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem newsletter');
    }

    const { searchParams } = new URL(req.url);
    const rawPage = parseInt(searchParams.get('page') || '1');
    const page = Math.max(1, rawPage);
    const rawLimit = parseInt(searchParams.get('limit') || '30');
    const limit = Math.min(Math.max(1, rawLimit), 100);

    const result = await getSubscriptions({ page, limit });

    // Also fetch recent campaigns
    const campaigns = await db
      .select()
      .from(newsletterCampaigns)
      .orderBy(desc(newsletterCampaigns.sentAt))
      .limit(10);

    return ResponseWrapper.success({
      ...result,
      campaigns,
    });
  } catch (error: any) {
    console.error('[API_NEWSLETTER_GET] Error:', error);
    return ResponseWrapper.serverError('Lỗi khi tải danh sách newsletter', error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission('write:newsletter');
    if (!auth) {
      return ResponseWrapper.forbidden('Bạn không có quyền gửi newsletter');
    }

    const { subject, message, title } = await req.json();
    if (!subject || !message) {
      return ResponseWrapper.error('Thiếu tiêu đề hoặc nội dung email', 400);
    }

    const recipients = await getActiveSubscriptionEmails();

    if (recipients.length === 0) {
      return ResponseWrapper.error(
        'Không tìm thấy người nhận email hợp lệ (đã bị ẩn thông tin PII hoặc không hợp lệ)',
        400
      );
    }

    logger.info(`Sending broadcast to ${recipients.length} valid users: ${subject}`);

    // We'll use the sendEmail helper
    const { sendEmail: mailer } = await import('@/lib/mail/mail');

    // We send emails in background to avoid blocking the request
    Promise.all(
      recipients.map((subscriber) => {
        const name = subscriber.name || 'Bạn';
        const personalizedMessage = message.replace(/{name}/g, name);
        const personalizedSubject = subject.replace(/{name}/g, name);

        return mailer({
          to: subscriber.email,
          subject: personalizedSubject,
          html: wrapEmailHtml(
            title || 'Bộ sưu tập mới',
            'bell',
            `
              <p>Xin chào&nbsp;<strong class="text-highlight">${name},</strong></p>
              <div style="font-size: 15px; line-height: 1.7; color: #333;">
                ${personalizedMessage.replace(/\\n/g, '<br/>')}
              </div>
              <div class="btn-container">
                <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}" class="btn">Khám phá ngay</a>
              </div>
              <p style="font-size: 12px; color: #999; text-align: center; margin-top: 30px;">
                Bạn nhận được email này vì đã đăng ký nhận tin từ website chúng tôi.<br/>
                <a href="#" style="color: #000;">Hủy đăng ký</a>
              </p>
            `
          ),
        }).catch((e: any) =>
          logger.error({ err: e }, `Failed to send newsletter to ${subscriber.email}`)
        );
      })
    );

    // Save campaign to history
    try {
      await db.insert(newsletterCampaigns).values({
        title: title || 'Chiến dịch mới',
        subject,
        message,
        recipientCount: recipients.length,
        adminId: (auth as any).id,
      });
    } catch (e) {
      logger.error({ err: e }, 'Failed to save campaign history');
    }

    const result = {
      recipients: recipients.length,
    };

    return ResponseWrapper.success(
      result,
      `Đã bắt đầu gửi email cho ${recipients.length} người nhận.`
    );
  } catch (error: any) {
    console.error('[API_NEWSLETTER_POST] Error:', error);
    return ResponseWrapper.serverError('Lỗi khi gửi email hàng loạt', error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requirePermission('write:newsletter');
    if (!auth) {
      return ResponseWrapper.forbidden('Bạn không có quyền xóa chiến dịch');
    }

    const { searchParams } = new URL(req.url);
    const idParam = searchParams.get('id');
    if (!idParam) {
      return ResponseWrapper.error('ID chiến dịch là bắt buộc', 400);
    }

    const id = parseInt(idParam);
    if (isNaN(id)) {
      return ResponseWrapper.error('ID chiến dịch không hợp lệ', 400);
    }

    await db.delete(newsletterCampaigns).where(eq(newsletterCampaigns.id, id));

    await logAdminAction(
      (auth as any).id,
      'DELETE_NEWSLETTER_CAMPAIGN',
      'newsletter_campaign',
      String(id),
      null,
      { id },
      req
    ).catch(console.error);

    return ResponseWrapper.success(null, 'Đã xóa chiến dịch thành công');
  } catch (error: any) {
    console.error('[API_NEWSLETTER_DELETE] Error:', error);
    return ResponseWrapper.serverError('Lỗi khi xóa chiến dịch', error);
  }
}
