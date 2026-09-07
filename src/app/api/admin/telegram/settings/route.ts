import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';
import {
  getTelegramConfig,
  saveTelegramConfig,
  maskToken,
  TelegramBotConfig,
} from '@/lib/telegram/config';

export const dynamic = 'force-dynamic';

/**
 * Lấy cấu hình Telegram Bot
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:settings');
    if (!admin)
      return ResponseWrapper.forbidden(
        'Bạn không có quyền xem cấu hình Telegram (Yêu cầu quyền read:settings)'
      );

    const config = await getTelegramConfig();
    const { botToken: _rawToken, ...safeConfig } = config;

    return ResponseWrapper.success({
      ...safeConfig,
      botTokenMasked: maskToken(config.botToken),
      hasToken: Boolean(config.botToken),
    });
  } catch (error) {
    console.error('[API Telegram Settings GET] Error:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

/**
 * Cập nhật cấu hình Telegram Bot
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:settings');
    if (!admin)
      return ResponseWrapper.forbidden(
        'Bạn không có quyền sửa đổi cấu hình Telegram (Yêu cầu quyền write:settings)'
      );

    const body = await request.json();
    const current = await getTelegramConfig();

    // Nếu người dùng không nhập token mới (đang để trống hoặc dạng masked), giữ lại token cũ
    let botToken = current.botToken;
    if (
      typeof body.botToken === 'string' &&
      body.botToken.trim() &&
      !body.botToken.includes('...')
    ) {
      botToken = body.botToken.trim();
    }

    const payload: Partial<TelegramBotConfig> = {
      enabled: typeof body.enabled === 'boolean' ? body.enabled : current.enabled,
      botToken,
      authorizedChatIds: Array.isArray(body.authorizedChatIds)
        ? body.authorizedChatIds
        : current.authorizedChatIds,
      notifications: {
        ...current.notifications,
        ...(body.notifications || {}),
      },
      quickButtons: Array.isArray(body.quickButtons) ? body.quickButtons : current.quickButtons,
    };

    const updated = await saveTelegramConfig(payload);

    await logAdminAction(
      admin.userId,
      'UPDATE_TELEGRAM_SETTINGS',
      'site_settings',
      'telegram_bot_config',
      { enabled: current.enabled, notifications: current.notifications },
      { enabled: updated.enabled, notifications: updated.notifications },
      request
    );

    const { botToken: _rawUpdatedToken, ...safeUpdated } = updated;

    return ResponseWrapper.success(
      {
        ...safeUpdated,
        botTokenMasked: maskToken(updated.botToken),
        hasToken: Boolean(updated.botToken),
      },
      'Cập nhật cấu hình Telegram Bot thành công!'
    );
  } catch (error) {
    console.error('[API Telegram Settings POST] Error:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
