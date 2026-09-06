import { NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';

export const dynamic = 'force-dynamic';

/**
 * Endpoint kiểm tra Sentry ở Localhost / Production.
 * Truy cập: GET /api/test-sentry
 */
export async function GET() {
  try {
    const isConfigured = Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN);

    // Gửi một test message hoặc chủ động bắt exception
    const testError = new Error('Test Sentry Error: TOAN STORE Diagnostic Exception at localhost');
    Sentry.captureException(testError, {
      extra: {
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
        diagnostic: 'User triggered test error from /api/test-sentry',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Sentry test event đã được kích hoạt thành công!',
      configured: isConfigured,
      dsnSet: isConfigured ? 'Đã cấu hình' : 'Chưa thiết lập NEXT_PUBLIC_SENTRY_DSN trong .env',
      note: isConfigured
        ? 'Vui lòng kiểm tra tab "Issues" trên Sentry Dashboard trong 5-10 giây tới.'
        : 'Hãy dán DSN vào file .env để Sentry có thể gửi dữ liệu lên cloud.',
    });
  } catch (err) {
    return NextResponse.json({ success: false, error: (err as Error).message }, { status: 500 });
  }
}
