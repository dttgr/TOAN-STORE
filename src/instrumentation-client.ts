const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (sentryDsn) {
  void import('@sentry/nextjs').then((Sentry) => {
    Sentry.init({
      dsn: sentryDsn,
      tracesSampleRate: 1.0,
      debug: false,
      replaysOnErrorSampleRate: 1.0,
      replaysSessionSampleRate: 0.1,
    });
  });
}

export const onRouterTransitionStart = (...args: any[]) => {
  if (!sentryDsn) return;
  void import('@sentry/nextjs').then((Sentry) => {
    (Sentry.captureRouterTransitionStart as (...transitionArgs: any[]) => unknown)(...args);
  });
};
