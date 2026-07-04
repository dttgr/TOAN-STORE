import { ResponseWrapper } from '@/lib/api/api-response';
import { isMomoConfigured } from '@/lib/payment/momo';
import { isVNPayConfigured } from '@/lib/payment/vnpay';

export const dynamic = 'force-dynamic';

export async function GET() {
  return ResponseWrapper.success({
    cod: true,
    bankTransfer: true,
    momo: isMomoConfigured(),
    vnpay: isVNPayConfigured(),
  });
}
