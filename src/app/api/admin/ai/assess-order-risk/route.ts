import { NextRequest } from 'next/server';
import { getOrderById } from '@/lib/db/repositories/order';
import { db } from '@/lib/db/drizzle';
import { orders as ordersTable } from '@/lib/db/schema';
import { eq, and, count, inArray } from 'drizzle-orm';
import { assessOrderRisk } from '@/lib/ai/gemini';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { decrypt } from '@/lib/security/encryption';
import { withRateLimit } from '@/lib/api/with-rate-limit';

async function assessOrderRiskHandler(request: NextRequest) {
  try {
    // 1. Phân quyền: Cần quyền xem đơn hàng read:orders
    const admin = await requirePermission('read:orders');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền đánh giá rủi ro đơn hàng');
    }

    const body = await request.json();
    const { orderId } = body;

    if (!orderId) {
      return ResponseWrapper.error('Thiếu mã ID đơn hàng (orderId)', 400);
    }

    const id = parseInt(orderId);
    if (isNaN(id)) {
      return ResponseWrapper.error('ID đơn hàng không hợp lệ', 400);
    }

    // 2. Lấy thông tin chi tiết đơn hàng
    const order = await getOrderById(id);
    if (!order) {
      return ResponseWrapper.notFound('Không tìm thấy đơn hàng');
    }

    // Trích xuất thông tin giao hàng
    let deliveryName = order.customer_name || 'Khách vãng lai';
    let deliveryPhone = '';
    let deliveryAddress = '';
    let deliveryCity = order.delivery_city || '';
    let deliveryDistrict = '';
    let deliveryWard = '';

    if (order.shipping_address_snapshot) {
      try {
        const snapshot =
          typeof order.shipping_address_snapshot === 'string'
            ? JSON.parse(order.shipping_address_snapshot)
            : order.shipping_address_snapshot;

        deliveryName =
          snapshot.recipientName || snapshot.fullName || order.customer_name || 'Khách vãng lai';
        deliveryPhone = snapshot.phone ? decrypt(snapshot.phone) : '';
        deliveryAddress = snapshot.address ? decrypt(snapshot.address) : '';
        deliveryCity = snapshot.city || order.delivery_city || '';
        deliveryDistrict = snapshot.district || '';
        deliveryWard = snapshot.ward || '';
      } catch (e) {
        console.error('Error parsing shipping snapshot:', e);
      }
    }

    // Nếu không có snapshot phone, thử dùng phone lưu trong bảng orders
    if (!deliveryPhone && order.phone) {
      try {
        deliveryPhone = decrypt(order.phone);
      } catch {
        deliveryPhone = order.phone;
      }
    }

    // Nếu không có snapshot address, thử dùng address thô nếu có
    if (!deliveryAddress) {
      deliveryAddress = order.delivery_address || 'Không có';
    }

    // 3. Lấy lịch sử mua hàng của User này để AI phân tích
    let historyOrderCount = 0;
    let historyCancelledCount = 0;

    if (order.user_id) {
      // Đếm số đơn hàng thành công (delivered, confirmed, processing, shipped)
      const [successResult] = await db
        .select({ count: count() })
        .from(ordersTable)
        .where(
          and(
            eq(ordersTable.userId, order.user_id),
            inArray(ordersTable.status, [
              'delivered',
              'confirmed',
              'processing',
              'shipped',
              'payment_received',
            ])
          )
        );
      historyOrderCount = successResult?.count || 0;

      // Đếm số đơn đã hủy
      const [cancelledResult] = await db
        .select({ count: count() })
        .from(ordersTable)
        .where(and(eq(ordersTable.userId, order.user_id), eq(ordersTable.status, 'cancelled')));
      historyCancelledCount = cancelledResult?.count || 0;
    }

    // 4. Gọi AI Gemini phân tích
    const riskAssessment = await assessOrderRisk({
      orderNumber: order.order_number,
      totalAmount: parseFloat(String(order.total || 0)),
      paymentMethod: order.payment_method || 'cod',
      deliveryName,
      deliveryPhone,
      deliveryAddress,
      deliveryCity,
      deliveryDistrict: deliveryDistrict || undefined,
      deliveryWard: deliveryWard || undefined,
      notes: order.notes,
      userEmail: order.customer_email || undefined,
      historyOrderCount,
      historyCancelledCount,
    });

    return ResponseWrapper.success(riskAssessment);
  } catch (error: any) {
    console.error('[API_ADMIN_AI_ASSESS_ORDER_RISK] Error:', error);
    return ResponseWrapper.serverError('Không thể kết nối với AI Gemini. Vui lòng thử lại sau.');
  }
}

// Rate limit: Tối đa 30 yêu cầu mỗi giờ
export const POST = withRateLimit(assessOrderRiskHandler, {
  tag: 'admin_ai_assess_order_risk',
  limit: 30,
  windowMs: 60 * 60 * 1000,
});
