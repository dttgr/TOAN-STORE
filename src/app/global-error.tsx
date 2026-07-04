'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
    void import('@sentry/nextjs').then((Sentry) => {
      Sentry.captureException(error);
    });
  }, [error]);

  return (
    <html>
      <body>
        <div className="flex min-h-screen flex-col items-center justify-center p-4 text-center">
          <h2 className="mb-4 text-2xl font-bold">Đã xảy ra lỗi hệ thống!</h2>
          <p className="mb-6 text-gray-600">Đội ngũ kỹ thuật đã được thông báo.</p>
          <button
            onClick={() => reset()}
            className="rounded bg-black px-4 py-2 text-white hover:bg-gray-800"
          >
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
