import { NextRequest, NextResponse } from 'next/server';
import { createErrorResponse, withErrorHandling } from '@/lib/api/api-utils';
import { withRateLimit } from '@/lib/api/with-rate-limit';

async function confirmPaymentHandler(_req: NextRequest): Promise<NextResponse> {
  return createErrorResponse(
    'Thanh toán chuyển khoản được SePay tự động xác nhận. Vui lòng không gửi bill, số tiền chuyển hoặc chứng từ qua form thủ công.',
    410
  );
}

export const POST = withRateLimit(withErrorHandling(confirmPaymentHandler), {
  tag: 'payment-confirm-disabled',
  limit: 10,
  windowMs: 60 * 60 * 1000,
});
