import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { vouchers } from '@/lib/db/schema';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

const WHEEL_PRIZES = [
  { id: 1, label: 'Giảm 5%', code: 'SPIN5OFF', discount: 5, type: 'percent' },
  { id: 2, label: 'Freeship 30k', code: 'SPINFREESHIP', discount: 30000, type: 'fixed' },
  { id: 3, label: 'Giảm 10%', code: 'SPIN10OFF', discount: 10, type: 'percent' },
  { id: 4, label: 'Chúc bạn may mắn lần sau', code: null, discount: 0, type: 'none' },
  { id: 5, label: 'Giảm 50k', code: 'SPIN50K', discount: 50000, type: 'fixed' },
  { id: 6, label: 'Voucher 15%', code: 'SPIN15OFF', discount: 15, type: 'percent' },
];

async function spinWheelHandler(request: NextRequest) {
  try {
    const session = await verifyAuth();

    // Pick a weighted random prize (ensure code exists for winners)
    const randomIndex = Math.floor(Math.random() * WHEEL_PRIZES.length);
    const prize = WHEEL_PRIZES[randomIndex];

    return ResponseWrapper.success({
      prizeIndex: randomIndex,
      prizeLabel: prize.label,
      voucherCode: prize.code,
      discount: prize.discount,
    });
  } catch (error) {
    console.error('Lỗi API Vòng quay may mắn:', error);
    return ResponseWrapper.serverError('Lỗi server', error);
  }
}

export const POST = withRateLimit(spinWheelHandler, {
  tag: 'spin-wheel-api',
  limit: 5,
  windowMs: 60 * 1000,
});
