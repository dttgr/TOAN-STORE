import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { orders } from '@/lib/db/schema';
import { desc, eq } from 'drizzle-orm';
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

export async function POST(request: NextRequest) {
  // 1. Xác thực API Key đối tác với scope write:orders
  const auth = await validateExternalApiKey(request, 'write:orders');
  if (!auth.success) {
    return ResponseWrapper.error(auth.error || 'Unauthorized access', 401);
  }

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.error('JSON body không hợp lệ', 400);
    }

    const { orderNumber, status, trackingNumber, carrier } = body;

    if (!orderNumber || !status) {
      return ResponseWrapper.error('Thiếu trường orderNumber hoặc status bắt buộc', 400);
    }

    // Validate status
    const validStatuses = [
      'pending',
      'pending_payment_confirmation',
      'payment_received',
      'confirmed',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
      'refunded',
    ];

    if (!validStatuses.includes(status)) {
      return ResponseWrapper.error('Trạng thái status không hợp lệ', 400);
    }

    // 2. Tìm đơn hàng
    const [order] = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
      })
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);

    if (!order) {
      return ResponseWrapper.notFound('Không tìm thấy đơn hàng với mã số này');
    }

    // 3. Cập nhật status bằng repo (đảm bảo đồng bộ tồn kho và thông báo)
    const { updateOrderStatus } = await import('@/lib/db/repositories/order');
    await updateOrderStatus(orderNumber, status);

    // 4. Cập nhật trackingNumber và carrier nếu có
    const updateFields: any = {};
    if (trackingNumber !== undefined) updateFields.trackingNumber = trackingNumber;
    if (carrier !== undefined) updateFields.carrier = carrier;

    if (Object.keys(updateFields).length > 0) {
      await db.update(orders).set(updateFields).where(eq(orders.orderNumber, orderNumber));
    }

    return ResponseWrapper.success({
      message: 'Cập nhật trạng thái đơn hàng đối tác thành công',
      orderNumber,
      status,
      trackingNumber: trackingNumber || null,
      carrier: carrier || null,
      partner: auth.keyName,
    });
  } catch (error: any) {
    console.error('[External Orders POST] Error:', error);
    const errMsg = error?.message || String(error);
    if (errMsg.includes('Invalid status transition') || errMsg.includes('transition')) {
      return ResponseWrapper.error(errMsg, 400);
    }
    return ResponseWrapper.serverError('Lỗi máy chủ khi cập nhật đơn hàng', error);
  }
}
