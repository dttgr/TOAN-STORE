import { getWebhookInfo, setWebhook } from '@/lib/telegram/telegram-client';

/**
 * Trình Quản Lý & Tự Phục Hồi Webhook Telegram (Lifecycle & Resilience Manager)
 * Đảm bảo khi Docker restart hoặc server redeploy, Webhook URL và Secret Token
 * luôn được tự động đồng bộ chuẩn xác với Telegram Bot API mà không cần can thiệp thủ công.
 */
export async function syncWebhookWithTelegram(): Promise<{
  success: boolean;
  action: 'synced' | 'already_configured' | 'skipped' | 'failed';
  message: string;
}> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const webhookUrl = process.env.TELEGRAM_WEBHOOK_URL;
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET || process.env.CRON_SECRET;

  if (!token) {
    return {
      success: false,
      action: 'skipped',
      message: 'TELEGRAM_BOT_TOKEN is not configured.',
    };
  }

  if (!webhookUrl) {
    return {
      success: true,
      action: 'skipped',
      message: 'TELEGRAM_WEBHOOK_URL is not configured (Bot may be operating in Polling/Dev mode).',
    };
  }

  try {
    console.log('[Telegram Webhook Manager] Checking current webhook registration status...');
    const infoRes = await getWebhookInfo();

    if (!infoRes.ok) {
      console.warn(
        '[Telegram Webhook Manager] Failed to query getWebhookInfo:',
        infoRes.description
      );
    }

    const currentUrl = infoRes.result?.url || '';
    const hasCustomCert = infoRes.result?.has_custom_certificate || false;

    // Chuẩn hóa URL webhook đích (vd: https://toanstore.com/api/webhooks/telegram)
    const targetUrl = webhookUrl.trim();

    // Nếu webhook đã đúng URL và không có lỗi cấu hình
    if (currentUrl === targetUrl && !infoRes.result?.last_error_date) {
      console.log(
        `[Telegram Webhook Manager] Webhook is already correctly registered at: ${currentUrl}`
      );
      return {
        success: true,
        action: 'already_configured',
        message: `Webhook already registered to ${currentUrl}`,
      };
    }

    console.log(`[Telegram Webhook Manager] Synchronizing webhook -> ${targetUrl}...`);
    const setRes = await setWebhook(targetUrl, webhookSecret, {
      drop_pending_updates: false,
      allowed_updates: ['message', 'callback_query'],
    });

    if (setRes.ok) {
      console.log(
        `[Telegram Webhook Manager] ✅ Webhook successfully set to ${targetUrl} with secret token.`
      );
      return {
        success: true,
        action: 'synced',
        message: `Successfully configured webhook at ${targetUrl}`,
      };
    } else {
      console.error('[Telegram Webhook Manager] ❌ Failed to setWebhook:', setRes.description);
      return {
        success: false,
        action: 'failed',
        message: setRes.description || 'Unknown error setting webhook',
      };
    }
  } catch (err: any) {
    console.error('[Telegram Webhook Manager] Unexpected error during sync:', err?.message);
    return {
      success: false,
      action: 'failed',
      message: err?.message || 'Exception during webhook sync',
    };
  }
}
