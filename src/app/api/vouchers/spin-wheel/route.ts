import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { vouchers } from '@/lib/db/schema';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { getRedisConnection } from '@/lib/redis/redis';

const WHEEL_PRIZES = [
  { id: 1, label: 'Giảm 5%', code: 'SPIN5OFF', discount: 5, type: 'percent', weight: 40 },
  {
    id: 2,
    label: 'Freeship 30k',
    code: 'SPINFREESHIP',
    discount: 30000,
    type: 'fixed',
    weight: 30,
  },
  { id: 3, label: 'Giảm 10%', code: 'SPIN10OFF', discount: 10, type: 'percent', weight: 10 },
  { id: 4, label: 'Chúc bạn may mắn lần sau', code: null, discount: 0, type: 'none', weight: 15 },
  { id: 5, label: 'Giảm 50k', code: 'SPIN50K', discount: 50000, type: 'fixed', weight: 4 },
  { id: 6, label: 'Voucher 15%', code: 'SPIN15OFF', discount: 15, type: 'percent', weight: 1 },
];

async function spinWheelHandler(request: NextRequest) {
  const session = await verifyAuth();
  if (!session) {
    return ResponseWrapper.unauthorized('Bạn cần đăng nhập để tham gia quay thưởng');
  }

  const redis = getRedisConnection();
  const today = new Date().toISOString().split('T')[0];
  const lockKey = `spin-wheel:user:${session.userId}:${today}`;

  // Acquire 24-hour lock to limit to 1 spin per day
  const setOption = await redis.set(lockKey, '1', 'EX', 86400, 'NX');
  if (setOption !== 'OK') {
    return ResponseWrapper.error(
      'Bạn đã quay thưởng ngày hôm nay rồi. Hãy quay lại vào ngày mai!',
      400
    );
  }

  try {
    // Weighted random selection
    const totalWeight = WHEEL_PRIZES.reduce((sum, p) => sum + p.weight, 0);
    const randomNum = Math.floor(Math.random() * totalWeight);

    let cumulativeWeight = 0;
    let prizeIndex = 0;
    for (let i = 0; i < WHEEL_PRIZES.length; i++) {
      cumulativeWeight += WHEEL_PRIZES[i].weight;
      if (randomNum < cumulativeWeight) {
        prizeIndex = i;
        break;
      }
    }
    const prize = WHEEL_PRIZES[prizeIndex];

    let generatedCode = null;

    if (prize.code && prize.type !== 'none') {
      // Generate a unique code (e.g. SPIN5OFF-A4F7G) to satisfy the UNIQUE constraint in DB
      generatedCode = `${prize.code}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

      // Date constraints
      const validUntil = new Date();
      validUntil.setDate(validUntil.getDate() + 30); // Valid for 30 days

      // Save voucher to DB
      await db.insert(vouchers).values({
        code: generatedCode,
        value: String(prize.discount),
        discountType: prize.type as 'fixed' | 'percent',
        recipientUserId: session.userId,
        status: 'active',
        validUntil,
        description: `Voucher ${prize.label} từ Vòng quay may mắn`,
      });
    }

    return ResponseWrapper.success({
      prizeIndex,
      prizeLabel: prize.label,
      voucherCode: generatedCode,
      discount: prize.discount,
    });
  } catch (error) {
    console.error('Lỗi API Vòng quay may mắn:', error);
    // Release lock on server error so the user isn't locked out due to transient failures
    await redis.del(lockKey);
    return ResponseWrapper.serverError('Lỗi server', error);
  }
}

export const POST = withRateLimit(spinWheelHandler, {
  tag: 'spin-wheel-api',
  limit: 5,
  windowMs: 60 * 1000,
});
