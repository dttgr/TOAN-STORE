import { NextRequest } from 'next/server';
import { executeQuery } from '@/lib/db/mysql';
import { verifyAuth } from '@/lib/auth/auth';
import { encrypt } from '@/lib/security/encryption';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * PUT - Cập nhật địa chỉ giao hàng cho một đơn hàng cụ thể.
 * Chế độ bảo mật:
 * 1. Yêu cầu đăng nhập.
 * 2. Chỉ chủ sở hữu mới có quyền sửa đổi.
 * 3. Chỉ được thay đổi nếu đơn hàng chưa bắt đầu xử lý (pending / pending_payment_confirmation).
 * Ghi nhật ký:
 * 4. Ghi system log (level=info) để admin có thể tra cứu lịch sử thay đổi địa chỉ.
 * 5. Đẩy notification bell cho user xác nhận thay đổi thành công.
 */
async function putHandler(
  request: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }

    const resolvedParams = await params;
    const { orderNumber } = resolvedParams;
    const body = await request.json();
    const { name, phone, address, city, district, ward } = body;

    if (!name || !phone || !address || !city || !district || !ward) {
      return ResponseWrapper.error('Thiếu thông tin địa chỉ giao hàng cần thiết', 400);
    }

    // Prepare address snapshot object
    const newAddressSnapshot = {
      name,
      recipientName: name,
      phone: encrypt(phone),
      address: encrypt(address),
      city,
      district,
      ward,
    };

    // 1. Fetch order to verify ownership and status
    const orders = await executeQuery<any[]>(
      `SELECT id, user_id, status, shipping_address_snapshot FROM orders WHERE order_number = ? LIMIT 1`,
      [orderNumber]
    );

    if (!orders || orders.length === 0) {
      return ResponseWrapper.notFound('Không tìm thấy đơn hàng');
    }

    const order = orders[0];

    // 2. Security checks
    if (order.user_id !== Number(session.userId)) {
      return ResponseWrapper.forbidden();
    }

    // Only allow updating if not shipped yet
    const allowedStatuses = ['pending', 'pending_payment_confirmation'];
    if (!allowedStatuses.includes(order.status)) {
      return ResponseWrapper.error(
        'Không thể cập nhật địa chỉ. Đơn hàng đã được xử lý hoặc đang giao.',
        400
      );
    }

    // 3. Update the encrypted address snapshot.
    await executeQuery(
      `UPDATE orders 
       SET 
          shipping_address_snapshot = ?,
          updated_at = NOW()
       WHERE id = ?`,
      [JSON.stringify(newAddressSnapshot), order.id]
    );

    // 4. Ghi system log để admin có thể tra cứu thay đổi địa chỉ (level=info)
    try {
      const { db } = await import('@/lib/db/drizzle');
      const { systemLogs } = await import('@/lib/db/schema');
      await db.insert(systemLogs).values({
        level: 'info',
        module: 'orders',
        message: `User ${session.userId} updated shipping address for order ${orderNumber}`,
        details: {
          orderId: order.id,
          orderNumber,
          userId: session.userId,
          newAddress: { name, city, district, ward },
        },
      });
    } catch (_) {
      // Non-critical — không để lỗi log làm fail request chính
    }

    // 5. Gửi notification bell cho user xác nhận thay đổi thành công
    const { createNotification } = await import('@/lib/notifications/notifications');
    await createNotification(
      session.userId,
      'order',
      'Địa chỉ giao hàng đã cập nhật',
      `Địa chỉ giao hàng của đơn #${orderNumber} đã được cập nhật thành công. Nếu không phải bạn thực hiện, hãy liên hệ hỗ trợ ngay.`,
      `/orders/${orderNumber}`
    );

    return ResponseWrapper.success(null, 'Cập nhật địa chỉ giao hàng thành công');
  } catch (error) {
    console.error('Lỗi khi cập nhật địa chỉ đơn hàng:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

export const PUT = withRateLimit(putHandler, {
  tag: 'public_order_shipping_put',
  limit: 15,
  windowMs: 15 * 60 * 1000,
});
