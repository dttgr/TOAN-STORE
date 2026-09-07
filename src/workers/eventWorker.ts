import { Worker, Job } from 'bullmq';
import redisConfiguration from '@/lib/redis/redis';
import { AppEvent } from '@/lib/events/eventBus';
import { decrypt } from '@/lib/security/encryption';

export interface OrderCreatedPayload {
  email: string;
  orderNumber: string;
  totalAmount: number | string;
  subtotal?: number | string;
  shipping?: number | string;
  tax?: number | string;
  shippingAddress?: {
    name?: string;
    fullName?: string;
    recipientName?: string;
    phone?: string;
    address?: string;
    city?: string;
    district?: string;
    ward?: string;
  };
  items: Array<{
    productName?: string;
    name?: string;
    quantity: number;
    price: number | string;
    size?: string;
  }>;
}

export interface OrderUpdatedPayload {
  orderId: number;
  orderNumber: string;
  newStatus: string;
}

export interface TierUpgradedPayload {
  userId: number;
  email?: string;
  fullName?: string;
  oldTier: string;
  newTier: string;
  totalPoints: number;
}

/**
 * Worker to process application events
 */
export const eventWorker = new Worker<AppEvent>(
  'app-events',
  async (job: Job<AppEvent>) => {
    const { type, payload } = job.data;
    console.log(`📡 Processing Event: ${type}`, payload);

    switch (type) {
      case 'order.created':
        await handleOrderCreated(payload);
        break;
      case 'order.updated':
        await handleOrderUpdated(payload);
        break;
      case 'tier.upgraded':
        await handleTierUpgraded(payload);
        break;
      // Add other event handlers here
      default:
        console.warn(`Unknown event type: ${type}`);
    }

    return { success: true };
  },
  {
    connection: redisConfiguration,
    concurrency: 5,
  }
);

// Event Handlers

function resolveOrderEmail(order: any, decrypt: any): string {
  if (order.shipping_address_snapshot) {
    try {
      const snapshot =
        typeof order.shipping_address_snapshot === 'string'
          ? JSON.parse(order.shipping_address_snapshot)
          : order.shipping_address_snapshot;
      if (snapshot && snapshot.email) {
        const decrypted = decrypt(snapshot.email);
        if (decrypted && decrypted !== '***') return decrypted;
      }
    } catch (e) {
      console.error('Error parsing shipping snapshot for email', e);
    }
  }
  if (order.customer_email) {
    return order.customer_email;
  }
  if (order.email && order.email !== '***') {
    try {
      return decrypt(order.email);
    } catch {
      return order.email;
    }
  }
  return '';
}

async function handleOrderCreated(payload: any) {
  const { orderId, orderNumber } = payload;
  let orderDetails = payload;

  if (orderId && (!payload.items || !payload.email)) {
    const { getOrderById } = await import('@/lib/db/repositories/order');
    const { decrypt } = await import('@/lib/security/encryption');
    const dbOrder = await getOrderById(orderId);
    if (!dbOrder) {
      console.error(`❌ [OrderCreated] Order not found for ID: ${orderId}`);
      return;
    }

    const decryptedEmail = resolveOrderEmail(dbOrder, decrypt);

    orderDetails = {
      email: decryptedEmail,
      orderNumber: dbOrder.order_number,
      totalAmount: dbOrder.total,
      subtotal: dbOrder.subtotal,
      shipping: dbOrder.shipping_fee,
      tax: dbOrder.tax,
      shippingAddress: {
        fullName: dbOrder.delivery_name || dbOrder.customer_name || '',
        phone: dbOrder.delivery_phone || '',
        address: dbOrder.delivery_address || '',
        city: dbOrder.delivery_city || '',
        district: dbOrder.delivery_district || '',
        ward: dbOrder.delivery_ward || '',
      },
      items: dbOrder.items.map((item: any) => ({
        productName: item.product_name,
        quantity: item.quantity,
        price: item.unit_price,
        size: item.size || undefined,
        color: item.color || undefined,
      })),
    };
  }

  const { email, totalAmount, shippingAddress, items, subtotal, shipping, tax } = orderDetails;
  const customerName = shippingAddress?.name || shippingAddress?.fullName || 'Quý khách';

  // 1. Send Order Confirmation Email
  const { sendOrderConfirmationEmail } = await import('@/lib/mail/email-templates');

  const addr = shippingAddress && typeof shippingAddress === 'object' ? shippingAddress : {};

  // Convert to OrderDetails format expected by the template
  const rawAddr = addr.address || addr.addressLine || '';
  const streetDec = rawAddr ? decrypt(rawAddr) : '';
  const phoneDec = addr.phone ? decrypt(addr.phone) : '';

  const details = {
    orderNumber,
    customerName,
    customerEmail: email,
    items: items.map((item: any) => ({
      name: item.productName || item.name || '',
      quantity: item.quantity,
      price: Number(item.price),
      size: item.size || undefined,
      color: item.color || undefined,
    })),
    subtotal: Number(subtotal || totalAmount),
    shipping: Number(shipping || 0),
    tax: Number(tax || 0),
    total: Number(totalAmount),
    shippingAddress: {
      fullName: String(addr.name || addr.fullName || addr.recipientName || customerName),
      phone: String(phoneDec),
      address: String(streetDec),
      city: String(addr.city || ''),
      district: String(addr.district || ''),
      ward: String(addr.ward || ''),
    },
  };

  // Queue email confirmation qua emailQueue — independent retry, DLQ support
  const { emailQueue } = await import('@/lib/queues/queue');
  const { generateOrderConfirmationHtml } = await import('@/lib/mail/email-templates');

  const emailHtml = await generateOrderConfirmationHtml(details);
  await emailQueue.add(
    'order-confirmation',
    {
      to: email,
      subject: `Xác nhận đơn hàng #${orderNumber} — TOAN Store`,
      html: emailHtml,
    },
    {
      // Email quan trọng — retry nhiều hơn default
      attempts: 5,
      backoff: { type: 'exponential', delay: 3000 },
    }
  );

  console.log(`✅ [OrderCreated] Email queued for Order #${orderNumber} → ${email}`);

  // 2. Bắn thông báo đơn hàng mới tức thì về Telegram Admin
  try {
    const { notifyNewOrder } = await import('@/lib/utils/telegram');
    const fullAddress = [streetDec, addr.ward, addr.district, addr.city].filter(Boolean).join(', ');
    await notifyNewOrder({
      orderNumber,
      totalAmount: Number(totalAmount),
      paymentMethod: orderDetails.paymentMethod || 'cod',
      customerName,
      phone: String(phoneDec || ''),
      itemCount: items.reduce((sum: number, it: any) => sum + (Number(it.quantity) || 1), 0),
      shippingAddress: fullAddress || undefined,
    });
    console.log(`📡 [OrderCreated] Telegram alert sent for Order #${orderNumber}`);
  } catch (tErr) {
    console.error('[OrderCreated] Failed to send Telegram order notification:', tErr);
  }
}

async function handleOrderUpdated(payload: OrderUpdatedPayload) {
  const { orderId, orderNumber, newStatus } = payload;
  console.log(`🔄 Processing Order Update: ${orderNumber} -> ${newStatus}`);

  const { getOrderById } = await import('@/lib/db/repositories/order');
  const { decrypt } = await import('@/lib/security/encryption');

  const order = await getOrderById(orderId);
  if (!order) {
    console.warn(`⚠️ Could not find order for orderId ${orderId}`);
    return;
  }

  const decryptedEmail = resolveOrderEmail(order, decrypt);
  if (!decryptedEmail) {
    console.warn(`⚠️ Could not find recipient email for order ${orderNumber}`);
    return;
  }

  const customerName = order.customer_name || 'bạn';

  const { emailQueue } = await import('@/lib/queues/queue');

  if (newStatus === 'shipped') {
    const { generateShippingNotificationHtml } = await import('@/lib/mail/email-templates');
    const { subject, html } = generateShippingNotificationHtml(
      customerName,
      orderNumber,
      order.tracking_number || 'Đang cập nhật',
      order.carrier || 'Giao hàng Tiêu chuẩn'
    );
    await emailQueue.add(
      'order-shipped',
      { to: decryptedEmail, subject, html },
      { attempts: 5, backoff: { type: 'exponential', delay: 3000 } }
    );
    console.log(
      `✅ [OrderShipped] Shipping Email queued for ${decryptedEmail} (order #${orderNumber})`
    );
  } else if (newStatus === 'delivered') {
    const { generateDeliveryConfirmationHtml } = await import('@/lib/mail/email-templates');
    const { subject, html } = generateDeliveryConfirmationHtml(customerName, orderNumber);
    await emailQueue.add(
      'order-delivered',
      { to: decryptedEmail, subject, html },
      { attempts: 5, backoff: { type: 'exponential', delay: 3000 } }
    );
    console.log(
      `✅ [OrderDelivered] Delivery Email queued for ${decryptedEmail} (order #${orderNumber})`
    );
  } else if (newStatus === 'cancelled') {
    const { generateOrderCancelledHtml } = await import('@/lib/mail/email-templates');
    const { subject, html } = generateOrderCancelledHtml(customerName, orderNumber);
    await emailQueue.add(
      'order-cancelled',
      { to: decryptedEmail, subject, html },
      { attempts: 5, backoff: { type: 'exponential', delay: 3000 } }
    );
    console.log(
      `✅ [OrderCancelled] Cancellation Email queued for ${decryptedEmail} (order #${orderNumber})`
    );
  } else if (newStatus === 'payment_received') {
    await emailQueue.add(
      'order-paid',
      {
        to: decryptedEmail,
        subject: `Xác nhận thanh toán đơn hàng #${orderNumber} thành công — TOAN Store`,
        html: `
          <div style="font-family: sans-serif; padding: 20px; line-height: 1.6; color: #333;">
            <h2 style="color: #10b981;">Thanh toán thành công!</h2>
            <p>Xin chào <strong>${customerName}</strong>,</p>
            <p>Chúng tôi đã nhận được số tiền thanh toán <strong>${parseFloat(order.total || '0').toLocaleString('vi-VN')}₫</strong> cho đơn hàng <strong>#${orderNumber}</strong>.</p>
            <p>Đơn hàng của bạn đang được đóng gói và sẽ được giao sớm nhất có thể.</p>
          </div>
        `,
      },
      { attempts: 5, backoff: { type: 'exponential', delay: 3000 } }
    );
    console.log(
      `✅ [OrderPaid] Payment Received Email queued for ${decryptedEmail} (order #${orderNumber})`
    );
  }
}

async function handleTierUpgraded(payload: TierUpgradedPayload) {
  const { userId, email, fullName, oldTier, newTier, totalPoints } = payload;
  console.log(`⭐ Processing Tier Upgrade for User ${userId}: ${oldTier} -> ${newTier}`);

  if (email && fullName) {
    const { emailQueue } = await import('@/lib/queues/queue');
    await emailQueue.add(
      'tier-upgraded',
      {
        to: email,
        subject: `Chúc mừng bạn đã thăng hạng thành viên ${newTier.toUpperCase()}! — TOAN Store`,
        html: `
          <div style="font-family: sans-serif; padding: 20px; line-height: 1.6; color: #333;">
            <h2 style="color: #6366f1;">Chúc mừng thăng hạng thành viên!</h2>
            <p>Xin chào <strong>${fullName}</strong>,</p>
            <p>Chúc mừng bạn đã chính thức đạt hạng thành viên <strong>${newTier.toUpperCase()}</strong> tại TOAN Store với tổng tích lũy <strong>${(totalPoints || 0).toLocaleString()} điểm</strong>.</p>
            <p>Hãy khám phá ngay các đặc quyền và ưu đãi độc quyền dành riêng cho hạng của bạn.</p>
          </div>
        `,
      },
      { attempts: 5, backoff: { type: 'exponential', delay: 3000 } }
    );
    console.log(`✅ [TierUpgraded] Email queued for ${email} for new tier ${newTier}`);
  } else {
    console.warn(
      `⚠️ Could not queue Tier Upgrade email. Missing email or fullName for User ${userId}`
    );
  }
}

eventWorker.on('completed', (job) => {
  console.log(`Event job ${job.id} (${job.data.type}) completed`);
});

eventWorker.on('failed', (job, err) => {
  console.error(`Event job ${job?.id} failed:`, err);
});
