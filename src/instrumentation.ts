const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    if (sentryDsn) {
      const Sentry = await import('@sentry/nextjs');
      Sentry.init({
        dsn: sentryDsn,
        tracesSampleRate: 1.0,
        debug: false,
      });
      console.log('[SERVICE_INITIALIZATION] Sentry initialized for Node.js runtime');
    }

    // [M-07 FIX] Khoi dong BullMQ workers tu dong khi server start
    // Next.js instrumentation.ts chay 1 lan duy nhat khi server khoi tao
    // Dam bao email queue duoc xu ly ngay ca khi khong co process rieng
    const shouldStartWorkers =
      process.env.ENABLE_WORKERS === 'true' ||
      (process.env.NODE_ENV === 'production' && process.env.DISABLE_WORKERS !== 'true');

    if (shouldStartWorkers) {
      try {
        await import('@/lib/queues/worker');
        console.log('[SERVICE_INITIALIZATION] BullMQ workers started successfully');
      } catch (error) {
        console.error('[SERVICE_INITIALIZATION] Failed to start BullMQ workers:', error);
        // Khong throw de tranh server crash neu Redis chua san sang
      }
    }
  }

  if (process.env.NEXT_RUNTIME === 'edge' && sentryDsn) {
    const Sentry = await import('@sentry/nextjs');
    Sentry.init({
      dsn: sentryDsn,
      tracesSampleRate: 1.0,
      debug: false,
    });
    console.log('[SERVICE_INITIALIZATION] Sentry initialized for Edge runtime');
  }
}

export const onRequestError = async (...args: any[]) => {
  if (!sentryDsn) return;
  const Sentry = await import('@sentry/nextjs');
  return (Sentry.captureRequestError as (...requestArgs: any[]) => unknown)(...args);
};
