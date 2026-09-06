import * as Sentry from '@sentry/nextjs';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('../sentry.server.config');

    // Tự động đồng bộ Webhook Telegram khi server khởi động lại (chạy nền non-blocking)
    import('@/lib/telegram/webhook-manager')
      .then((m) => m.syncWebhookWithTelegram())
      .catch((err) => {
        console.warn('[Instrumentation] Telegram webhook sync warning:', err?.message);
      });
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('../sentry.edge.config');
  }
}

export const onRequestError = Sentry.captureRequestError;
