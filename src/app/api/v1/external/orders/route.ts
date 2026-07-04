import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { orders } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import { validateExternalApiKey } from '@/lib/auth/external-api-auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function GET(request: NextRequest) {
  // 1. Xác thực API Key đối tác với scope read:orders
  const auth = await validateExternalApiKey(request, 'read:orders');
  if (!auth.success) {
    return ResponseWrapper.error(auth.error || 'Unauthorized access', 401);
  }

  try {
    const list = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        subtotal: orders.subtotal,
        shippingFee: orders.shippingFee,
        discount: orders.discount,
        total: orders.total,
        status: orders.status,
        placedAt: orders.placedAt,
        paymentMethod: orders.paymentMethod,
        paymentStatus: orders.paymentStatus,
        trackingNumber: orders.trackingNumber,
        carrier: orders.carrier,
      })
      .from(orders)
      .orderBy(desc(orders.placedAt))
      .limit(50);

    return ResponseWrapper.success({
      orders: list,
      partner: auth.keyName,
    });
  } catch (error) {
    console.error('[External Orders GET] Error:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
