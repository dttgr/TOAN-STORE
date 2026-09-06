import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { siteSettings } from '@/lib/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { invalidateCache } from '@/lib/redis/cache';

export const dynamic = 'force-dynamic';

const SMTP_KEYS = ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from'];

/**
 * GET - Lấy cấu hình SMTP hiệu lực (Từ Database hoặc Fallback từ Environment Variables).
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem cấu hình SMTP');

    // 1. Lấy cấu hình từ database
    const dbSettings = await db
      .select({
        key: siteSettings.key,
        value: siteSettings.value,
      })
      .from(siteSettings)
      .where(inArray(siteSettings.key, SMTP_KEYS));

    const dbMap: Record<string, string> = {};
    dbSettings.forEach((s) => {
      dbMap[s.key] = typeof s.value === 'string' ? s.value : String(s.value || '');
    });

    // 2. Lấy giá trị fallback từ biến môi trường
    const envHost = process.env.SMTP_HOST || process.env.SPRING_MAIL_HOST || 'smtp.gmail.com';
    const envPort = process.env.SMTP_PORT || process.env.SPRING_MAIL_PORT || '587';
    const envUser = process.env.SMTP_USER || process.env.MAIL_USERNAME || '';
    const envPass = process.env.SMTP_PASS || process.env.MAIL_PASSWORD || '';
    const envFrom = process.env.SMTP_FROM || '"TOAN Store" <no-reply@toanstore.com>';

    const effectiveHost = dbMap['smtp_host'] || envHost;
    const effectivePort = dbMap['smtp_port'] || envPort;
    const effectiveUser = dbMap['smtp_user'] || envUser;
    const effectiveFrom = dbMap['smtp_from'] || envFrom;
    const hasPassword = Boolean(dbMap['smtp_pass'] || envPass);

    const isCustomDb = Boolean(dbMap['smtp_host'] || dbMap['smtp_user']);

    return ResponseWrapper.success({
      smtp_host: effectiveHost,
      smtp_port: effectivePort,
      smtp_user: effectiveUser,
      smtp_from: effectiveFrom,
      has_password: hasPassword,
      source: isCustomDb ? 'database' : 'environment',
    });
  } catch (error) {
    console.error('Error fetching SMTP settings:', error);
    return ResponseWrapper.serverError('Lỗi server khi lấy cấu hình SMTP', error);
  }
}

/**
 * POST / PUT - Lưu cấu hình SMTP vào Database (site_settings).
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:settings');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thay đổi cấu hình SMTP');

    const body = await request.json();
    const { smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from } = body;

    const updates: Record<string, string> = {};
    if (smtp_host !== undefined) updates['smtp_host'] = String(smtp_host).trim();
    if (smtp_port !== undefined) updates['smtp_port'] = String(smtp_port).trim();
    if (smtp_user !== undefined) updates['smtp_user'] = String(smtp_user).trim();
    if (smtp_from !== undefined) updates['smtp_from'] = String(smtp_from).trim();

    // Chỉ cập nhật mật khẩu nếu người dùng nhập mật khẩu mới (khác chuỗi rỗng và khác mặt nạ bullet)
    if (smtp_pass && !smtp_pass.includes('•••')) {
      updates['smtp_pass'] = String(smtp_pass).trim();
    }

    for (const [key, value] of Object.entries(updates)) {
      const [existing] = await db
        .select()
        .from(siteSettings)
        .where(eq(siteSettings.key, key))
        .limit(1);

      if (existing) {
        await db.update(siteSettings).set({ value }).where(eq(siteSettings.key, key));
      } else {
        await db.insert(siteSettings).values({ key, value });
      }
    }

    // Invalidate Redis cache
    await invalidateCache('settings:all').catch(() => undefined);

    await logAdminAction(
      admin.userId,
      'UPDATE_SMTP_SETTINGS',
      'site_settings',
      0,
      null,
      { smtp_host, smtp_port, smtp_user, smtp_from },
      request
    );

    return ResponseWrapper.success(null, 'Đã lưu cấu hình SMTP thành công');
  } catch (error) {
    console.error('Error saving SMTP settings:', error);
    return ResponseWrapper.serverError('Lỗi server khi lưu cấu hình SMTP', error);
  }
}
