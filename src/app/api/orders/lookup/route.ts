import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  orders as ordersTable,
  users as usersTable,
  orderItems,
  productImages,
  productColors,
  productVariants,
} from '@/lib/db/schema';
import { eq, and, or, isNull, sql, desc } from 'drizzle-orm';
import { hashEmail, decrypt } from '@/lib/security/encryption';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

async function performLookup(orderNumber: string, email: string) {
  const emailHash = hashEmail(email);

  // 1. Query order basic info with Drizzle ORM
  // Complex WHERE clause for email matching (PII protection)
  const [order] = await db
    .select()
    .from(ordersTable)
    .leftJoin(usersTable, eq(ordersTable.userId, usersTable.id))
    .where(
      and(
        eq(ordersTable.orderNumber, orderNumber),
        or(
          eq(ordersTable.emailHash, emailHash),
          and(isNull(ordersTable.emailHash), eq(ordersTable.email, email)),
          and(eq(ordersTable.userId, usersTable.id), eq(usersTable.emailHash, emailHash))
        )
      )
    )
    .limit(1);

  if (!order) {
    return null;
  }

  const o = order.orders;

  // 2. Query order items with main image subquery and color fallback
  const items = await db
    .select({
      id: orderItems.id,
      orderId: orderItems.orderId,
      productId: orderItems.productId,
      productVariantId: orderItems.productVariantId,
      productName: orderItems.productName,
      sku: orderItems.sku,
      size: orderItems.size,
      color: sql<string>`COALESCE(${orderItems.color}, (SELECT pc.color_name FROM product_colors pc JOIN product_variants pv ON pc.id = pv.color_id WHERE pv.id = ${orderItems.productVariantId} LIMIT 1))`,
      quantity: orderItems.quantity,
      unitPrice: orderItems.unitPrice,
      totalPrice: orderItems.totalPrice,
      imageUrl: sql<string>`(SELECT url FROM ${productImages} WHERE ${productImages.productId} = ${orderItems.productId} AND ${productImages.isMain} = 1 LIMIT 1)`,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, o.id));

  // 3. Normalize to snake_case for the frontend Order interface
  let decryptedShippingAddress = o.shippingAddressSnapshot;
  if (decryptedShippingAddress && typeof decryptedShippingAddress === 'object') {
    const addr = decryptedShippingAddress as any;
    decryptedShippingAddress = {
      ...addr,
      phone: addr.phone ? decrypt(addr.phone) : '',
      email: addr.email ? decrypt(addr.email) : '',
      address: addr.address ? decrypt(addr.address) : '',
    };
  }

  return {
    order_number: o.orderNumber,
    placed_at: o.placedAt,
    status: o.status,
    subtotal: o.subtotal,
    shipping_fee: o.shippingFee,
    discount: o.discount,
    total: o.total,
    payment_method: o.paymentMethod,
    payment_status: o.paymentStatus,
    // shippingAddressSnapshot is already parsed JSON by Drizzle
    shipping_address: decryptedShippingAddress,
    phone:
      decryptedShippingAddress && (decryptedShippingAddress as any).phone
        ? (decryptedShippingAddress as any).phone
        : o.phone || '***',
    tracking_number: o.trackingNumber,
    carrier: o.carrier,
    items: items.map((item) => ({
      id: item.id,
      product_name: item.productName,
      size: item.size,
      color: item.color || null,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      image_url: item.imageUrl || null,
    })),
  };
}

/**
 * API Tra cứu đơn hàng dành cho khách vãng lai và người dùng chưa đăng nhập.
 * Chế độ bảo vệ PII: Yêu cầu cả Mã đơn hàng và Email trùng khớp (Email được hash để so khớp).
 */
async function lookupOrderHandler(request: NextRequest) {
  try {
    const { orderNumber, email } = await request.json();

    if (!orderNumber || !email) {
      return ResponseWrapper.error('Vui lòng nhập Mã đơn hàng và Email', 400);
    }

    const normalizedOrderNumber = String(orderNumber).trim();
    const normalizedEmail = String(email).trim().toLowerCase();

    if (!/^[a-zA-Z0-9_-]{6,80}$/.test(normalizedOrderNumber)) {
      return ResponseWrapper.error('Mã đơn hàng không hợp lệ', 400);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 255) {
      return ResponseWrapper.error('Email không hợp lệ', 400);
    }

    const orderDetails = await performLookup(normalizedOrderNumber, normalizedEmail);

    if (!orderDetails) {
      return ResponseWrapper.notFound('Không tìm thấy đơn hàng phù hợp');
    }

    return ResponseWrapper.success(orderDetails);
  } catch (error) {
    console.error('Order lookup error:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

export const POST = withRateLimit(lookupOrderHandler, {
  tag: 'order-lookup',
  limit: 20,
  windowMs: 15 * 60 * 1000,
});

export async function GET() {
  return ResponseWrapper.error('Use POST to avoid exposing personal data in URLs', 405);
}
