import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  orders as ordersTable,
  orderItems,
  productImages,
  productVariants,
  productColors,
} from '@/lib/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { verifyAuth } from '@/lib/auth/auth';
import { sendOrderCancelledEmail } from '@/lib/mail/email-templates';
import { createNotification } from '@/lib/notifications/notifications';
import { getOrderByNumber } from '@/lib/db/repositories/order';
import { decrypt } from '@/lib/security/encryption';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

const normalizePhone = (phone: string) => {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('84')) {
    cleaned = '0' + cleaned.substring(2);
  }
  return cleaned;
};

/**
 * API Lấy chi tiết đơn hàng cho trang Order Detail (User).
 */

// GET - Lấy chi tiết đơn hàng theo orderNumber
async function getHandler(
  request: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const { orderNumber } = await params;

    // 1. Get order from database
    const orders = await getOrderByNumber(orderNumber);
    const order = orders[0];

    if (!order) {
      console.warn(`[API Orders] Order not found: ${orderNumber}`);
      return ResponseWrapper.notFound('Không tìm thấy đơn hàng');
    }

    // 2. Check ownership
    const searchParams = request.nextUrl.searchParams;
    const verifyPhone = searchParams.get('phone');
    const verifyEmail = searchParams.get('email');

    if (order.userId) {
      const session = await verifyAuth();
      if (session && Number(order.userId) === Number(session.userId)) {
        // Authenticated: session matches order owner — proceed
      } else if (!session && (verifyPhone || verifyEmail)) {
        // Session expired/missing but caller provided phone or email as fallback.
        // Verify against the shipping address snapshot (same logic as guest orders).
        const snapshot =
          typeof order.shippingAddressSnapshot === 'string'
            ? JSON.parse(order.shippingAddressSnapshot)
            : order.shippingAddressSnapshot;

        const orderPhone = snapshot?.phone ? decrypt(snapshot.phone) : '';
        const orderEmail = snapshot?.email ? decrypt(snapshot.email) : '';

        const phoneMatches =
          verifyPhone && normalizePhone(orderPhone) === normalizePhone(verifyPhone);
        const emailMatches = verifyEmail && orderEmail.toLowerCase() === verifyEmail.toLowerCase();

        if (!phoneMatches && !emailMatches) {
          console.warn(
            `[API Orders] Session-less fallback failed for order: ${orderNumber}, userId: ${order.userId}`
          );
          return ResponseWrapper.forbidden('Thông tin xác minh không chính xác.');
        }
        // Phone/email matched — allow access (e.g. right after bank-transfer checkout)
      } else if (!session) {
        console.warn(
          `[API Orders] No session found for order: ${orderNumber}, userId: ${order.userId}`
        );
        return ResponseWrapper.forbidden('Bạn không có quyền xem đơn hàng này hoặc cần đăng nhập');
      } else {
        // session exists but userId mismatch
        console.warn(
          `[API Orders] User mismatch: Order owned by ${order.userId}, but session is user ${session.userId}`
        );
        return ResponseWrapper.forbidden('Bạn không có quyền xem đơn hàng này');
      }
    } else {
      // 2.1 Guest Order Security: Require phone/email verification if not logged in
      // This prevents strangers from guessing the order number alone.
      if (!verifyPhone && !verifyEmail) {
        return ResponseWrapper.forbidden(
          'Vui lòng cung cấp số điện thoại hoặc email để xem đơn hàng này.'
        );
      }

      // Check against snapshot data
      const snapshot =
        typeof order.shippingAddressSnapshot === 'string'
          ? JSON.parse(order.shippingAddressSnapshot)
          : order.shippingAddressSnapshot;

      const orderPhone = snapshot?.phone ? decrypt(snapshot.phone) : '';
      const orderEmail = snapshot?.email ? decrypt(snapshot.email) : '';

      const phoneMatches =
        verifyPhone && normalizePhone(orderPhone) === normalizePhone(verifyPhone);
      const emailMatches = verifyEmail && orderEmail.toLowerCase() === verifyEmail.toLowerCase();

      if (!phoneMatches && !emailMatches) {
        return ResponseWrapper.forbidden('Thông tin xác minh không chính xác.');
      }
    }

    // 3. Get order items with product details using Drizzle
    const items = await db
      .select({
        id: orderItems.id,
        productId: orderItems.productId,
        productVariantId: orderItems.productVariantId,
        name: orderItems.productName,
        unit_price: orderItems.unitPrice,
        quantity: orderItems.quantity,
        total_price: orderItems.totalPrice,
        size: orderItems.size,
        color: sql<string>`(SELECT ${productColors.colorName} FROM ${productColors} AS pc JOIN ${productVariants} AS pv ON pc.${productColors.id} = pv.${productVariants.colorId} WHERE pv.${productVariants.id} = ${orderItems.productVariantId} LIMIT 1)`,
        imageUrl: sql<string>`(SELECT url FROM ${productImages} WHERE product_id = ${orderItems.productId} AND is_main = 1 LIMIT 1)`,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    // 4. Enrich items with UI fields
    const enrichedItems = items.map((item: any) => ({
      ...item,
      image: item.imageUrl || '/placeholder.png',
    }));

    // 5. Flatten shipping address for UI
    const shipping =
      typeof order.shippingAddressSnapshot === 'string'
        ? JSON.parse(order.shippingAddressSnapshot)
        : order.shippingAddressSnapshot;

    const orderData = {
      id: order.id,
      order_number: order.orderNumber,
      status: order.status,
      subtotal: order.subtotal,
      shipping_fee: order.shippingFee,
      discount: order.discount,
      tax: order.tax,
      total: order.total,
      placed_at: order.placedAt,
      updated_at: order.updatedAt,
      payment_method: order.paymentMethod,
      payment_status: order.paymentStatus,
      tracking_number: order.trackingNumber,
      carrier: order.carrier,
      shipped_at: order.shippedAt,
      delivered_at: order.deliveredAt,
      payment_confirmed_at: order.paymentConfirmedAt,
      cancelled_at: order.cancelledAt,
      voucher_discount: order.voucherDiscount,
      voucher_code: order.promotionCode || null,
      giftcard_discount: order.giftcardDiscount,
      membership_discount: order.membershipDiscount,
      has_gift_wrapping: order.hasGiftWrapping,
      gift_wrap_cost: order.giftWrapCost,
      delivery_name: shipping?.name || '',
      delivery_phone: decrypt(shipping?.phone || ''),
      delivery_address: decrypt(shipping?.address || ''),
      delivery_city: shipping?.city || '',
      delivery_district: shipping?.district || '',
      delivery_ward: shipping?.ward || '',
      items: enrichedItems,
      user_id: order.userId,
    };

    return ResponseWrapper.success(orderData);
  } catch (error) {
    console.error('Lỗi khi lấy chi tiết đơn hàng:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

/**
 * Hàm dùng chung: Xử lý hủy đơn hàng từ phía người dùng.
 * Đảm bảo hoàn kho, gửi email và đẩy notification bell.
 */
async function cancelUserOrder(orderNumber: string, session: any): Promise<NextResponse> {
  const orders = await getOrderByNumber(orderNumber);
  const order = orders[0];

  if (!order) {
    return ResponseWrapper.notFound('Không tìm thấy đơn hàng') as unknown as NextResponse;
  }

  if (order.userId !== session.userId) {
    return ResponseWrapper.forbidden() as unknown as NextResponse;
  }

  if (order.status !== 'pending') {
    return ResponseWrapper.error(
      'Chỉ có thể hủy đơn hàng đang ở trạng thái chờ xử lý.',
      400
    ) as unknown as NextResponse;
  }

  // Hủy đơn & hoàn kho
  const { cancelOrder } = await import('@/lib/db/repositories/order');
  await cancelOrder(orderNumber);

  // Gửi email thông báo hủy
  const userSession = session as any;
  if (userSession.email) {
    sendOrderCancelledEmail(userSession.email, userSession.name || 'Bạn', orderNumber).catch(
      console.error
    );
  }

  // Đẩy notification bell
  await createNotification(
    session.userId,
    'order',
    'Đơn hàng đã hủy',
    `Bạn đã hủy đơn hàng #${orderNumber}. Nếu bạn đã thanh toán, vui lòng chờ hoàn tiền.`,
    `/orders/${orderNumber}`
  );

  return ResponseWrapper.success(null, 'Đã hủy đơn hàng thành công') as unknown as NextResponse;
}

/**
 * PUT - Hủy đơn hàng (giữ để tương thích với frontend cũ).
 * Delegate sang cancelUserOrder để tránh duplicate logic.
 */
async function putHandler(
  request: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const session = await verifyAuth();
    if (!session) return ResponseWrapper.unauthorized();

    const { orderNumber } = await params;
    const body = await request.json();
    const { status } = body;

    if (status !== 'cancelled') {
      return ResponseWrapper.error('Hành động không hợp lệ. Chỉ hỗ trợ hủy đơn.', 400);
    }

    return cancelUserOrder(orderNumber, session);
  } catch (error) {
    console.error('Lỗi khi hủy đơn hàng (PUT):', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

/**
 * DELETE - Hủy đơn hàng.
 * Delegate sang cancelUserOrder để tránh duplicate logic.
 */
async function deleteHandler(
  request: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const session = await verifyAuth();
    if (!session) return ResponseWrapper.unauthorized();

    const { orderNumber } = await params;
    if (!orderNumber) {
      return ResponseWrapper.error('Mã đơn hàng không hợp lệ', 400);
    }

    return cancelUserOrder(orderNumber, session);
  } catch (error) {
    console.error('Lỗi khi hủy đơn hàng (DELETE):', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

export const GET = withRateLimit(getHandler, {
  tag: 'public_order_detail_get',
  limit: 60,
  windowMs: 15 * 60 * 1000,
});

export const PUT = withRateLimit(putHandler, {
  tag: 'public_order_cancel_put',
  limit: 10,
  windowMs: 15 * 60 * 1000,
});

export const DELETE = withRateLimit(deleteHandler, {
  tag: 'public_order_cancel_delete',
  limit: 10,
  windowMs: 15 * 60 * 1000,
});
