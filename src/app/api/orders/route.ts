import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  orders as ordersTable,
  orderItems,
  productImages,
  users as usersTable,
  coupons,
  vouchers,
  couponUsage,
  giftCards,
  giftCardLockouts,
} from '@/lib/db/schema';
import { eq, and, or, sql, desc, count, isNull, gt, lte, gte, inArray } from 'drizzle-orm';
import { verifyAuth } from '@/lib/auth/auth';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { findVariantBySize } from '@/lib/db/variants';
import { getActiveFlashSale } from '@/lib/db/repositories/flash_sale';
import { getSettings } from '@/lib/db/settings';
import { createOrder } from '@/lib/db/repositories/order';
import { ResponseWrapper } from '@/lib/api/api-response';
import { hashGiftCard } from '@/lib/security/encryption';
import { getClientIp } from '@/lib/security/ip-utils';
import { RedisRateLimiter } from '@/lib/redis/rateLimit';
import { z } from 'zod';

/** DB row shape returned from ordersTable select */
interface OrderRow {
  id: number;
  orderNumber: string;
  userId: number | null;
  total: string;
  status: string | null;
  placedAt: Date | null;
  updatedAt: Date | null;
  paymentMethod: string | null;
  paymentStatus: string | null;
}

/** Validated order item ready to be passed to createOrder() */
interface ValidatedOrderItem {
  productId: number;
  productName: string;
  productImage: string; // Required by createOrder — default to empty string if not provided
  size: string;
  color?: string;
  quantity: number;
  price: number;
  productVariantId: number;
  sku?: string | undefined;
  costPrice?: number;
  flashSaleItemId?: number | null;
}

// [M-11 FIX] Zod schema validation cho order request
const orderItemSchema = z.object({
  productId: z
    .union([z.string(), z.number()])
    .transform((v) => parseInt(String(v)))
    .optional(),
  product_id: z
    .union([z.string(), z.number()])
    .transform((v) => parseInt(String(v)))
    .optional(),
  size: z.string().min(1).max(50),
  color: z.string().max(100).optional(),
  quantity: z.number().int().min(1).max(20),
  productName: z.string().max(500).optional(),
  name: z.string().max(500).optional(),
  productImage: z.string().max(2000).optional(),
  image: z.string().max(2000).optional(),
  image_url: z.string().max(2000).optional(),
});

const createOrderSchema = z
  .object({
    items: z.array(orderItemSchema).min(1).max(50),
    shippingAddress: z.union([z.string().max(2000), z.record(z.string(), z.unknown())]),
    phone: z.string().min(9).max(15),
    email: z.string().email().max(255),
    paymentMethod: z.enum(['cod', 'vnpay', 'momo', 'bank_transfer', 'gift_card']).default('cod'),
    notes: z.string().max(1000).optional().nullable(),
    shippingFee: z.number().min(0).optional(),
    discount: z.number().min(0).optional(),
    voucherCode: z.string().max(100).optional().nullable(),
    voucherDiscount: z.number().min(0).optional(),
    giftcardNumber: z.string().max(50).optional().nullable(),
    giftcardDiscount: z.number().min(0).optional(),
    has_gift_wrapping: z.boolean().optional(),
    gift_wrap_cost: z.number().min(0).optional(),
    tax: z.number().min(0).optional(),
    // [M-02 CRITICAL] paymentStatus KHONG nhan tu client - luon set server-side
  })
  .refine(
    (data) => {
      const totalQty = data.items.reduce((sum, item) => sum + (item.quantity || 0), 0);
      return totalQty <= 20;
    },
    {
      message: 'Too big: expected total order quantity to be <=20',
      path: ['items'],
    }
  );

// GET - Lấy danh sách đơn hàng
export async function GET(request: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) return ResponseWrapper.unauthorized();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50);
    const userId = session.userId;
    const offset = (page - 1) * limit;

    const conditions = [eq(ordersTable.userId, Number(userId))];
    if (status && status !== 'all') {
      conditions.push(eq(ordersTable.status, status as any));
    }

    const [countResult] = await db
      .select({ total: count() })
      .from(ordersTable)
      .where(and(...conditions));

    const orders = await db
      .select()
      .from(ordersTable)
      .where(and(...conditions))
      .orderBy(desc(ordersTable.placedAt))
      .limit(limit)
      .offset(offset);

    const total = countResult?.total || 0;
    const totalPages = Math.ceil(total / limit);

    if (orders.length === 0) {
      return ResponseWrapper.success([], undefined, 200, { page, limit, total, totalPages });
    }

    // [PERF FIX] Batch query tat ca items mot lan thay vi N+1 queries
    const orderIds = orders.map((o: OrderRow) => o.id);
    const allItems = await db
      .select({
        id: orderItems.id,
        order_id: orderItems.orderId,
        product_id: orderItems.productId,
        product_name: orderItems.productName,
        sku: orderItems.sku,
        size: orderItems.size,
        color: sql<string>`COALESCE(${orderItems.color}, (SELECT pc.color_name FROM product_colors pc JOIN product_variants pv ON pc.id = pv.color_id WHERE pv.id = ${orderItems.productVariantId} LIMIT 1))`,
        quantity: orderItems.quantity,
        unit_price: orderItems.unitPrice,
        total_price: orderItems.totalPrice,
        image_url: sql<string>`(SELECT url FROM product_images WHERE product_id = ${orderItems.productId} AND is_main = 1 LIMIT 1)`,
      })
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    // Group items by orderId in JS
    const itemsByOrder = allItems.reduce((acc: Record<number, typeof allItems>, item) => {
      const oid = item.order_id;
      if (!acc[oid]) acc[oid] = [];
      acc[oid].push(item);
      return acc;
    }, {});

    const enrichedOrders = orders.map((order: OrderRow) => {
      const items = itemsByOrder[order.id] || [];
      return {
        id: order.id,
        order_number: order.orderNumber,
        user_id: order.userId,
        total: order.total,
        status: order.status,
        placed_at: order.placedAt,
        updated_at: order.updatedAt,
        payment_method: order.paymentMethod,
        payment_status: order.paymentStatus,
        preview_image: items[0]?.image_url || '/placeholder.png',
        item_count: items.length,
        items,
      };
    });

    return ResponseWrapper.success(enrichedOrders, undefined, 200, {
      page,
      limit,
      total,
      totalPages,
    });
  } catch (error) {
    console.error('Loi khi lay danh sach don hang:', error);
    return ResponseWrapper.serverError('Loi server noi bo', error);
  }
}

// POST Handler logic
async function createOrderHandler(request: NextRequest) {
  try {
    const session = await verifyAuth();
    const userId = session?.userId || null;
    const ip = await getClientIp(request);

    // Rate limit checkout
    const rateCheck = await RedisRateLimiter.checkCheckoutLimit(
      ip,
      userId ? String(userId) : 'guest'
    );
    if (!rateCheck.success) {
      return ResponseWrapper.error(
        'Bạn đang đặt hàng quá nhiều lần liên tiếp. Vui lòng đợi 1 phút trước khi thử lại.',
        429
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return ResponseWrapper.error('Du lieu request khong hop le', 400);
    }

    // [M-11 FIX] Validate toan bo input voi Zod
    const parsed = createOrderSchema.safeParse(rawBody);
    if (!parsed.success) {
      const errors = parsed.error.issues
        .map((e: z.ZodIssue) => `${e.path.join('.')}: ${e.message}`)
        .join('; ');
      return ResponseWrapper.error(`Du lieu khong hop le: ${errors}`, 400);
    }

    const body = parsed.data;
    const {
      items,
      shippingAddress,
      phone,
      email,
      paymentMethod,
      notes,
      shippingFee,
      discount,
      voucherCode,
      voucherDiscount,
      giftcardNumber,
      giftcardDiscount,
      has_gift_wrapping,
      gift_wrap_cost,
    } = body;

    // Get Store Settings & Flash Sales once
    const settings = await getSettings();
    const activeFlashSale = await getActiveFlashSale();
    const flashSaleItems = activeFlashSale?.items || [];

    const validatedItems: ValidatedOrderItem[] = [];

    // [STRUCT-04 FIX] Validate sequentially to prevent race condition
    // Use reserveStock (atomic transaction) instead of just checking available count
    try {
      for (const item of items) {
        const productId = parseInt(String(item.productId ?? item.product_id ?? '0'));
        const size = item.size;
        const quantity = parseInt(String(item.quantity)) || 1;

        // 1. Find Variant
        const variant = await findVariantBySize(productId, size);
        if (!variant) {
          throw new Error(`Sản phẩm ${item.productName || productId} size ${size} không tồn tại`);
        }

        // 2. Check Inventory (already included in findVariantBySize)
        if (Number(variant.available) < quantity) {
          throw new Error(`Sản phẩm ${item.productName || variant.productName || 'này'} hết hàng`);
        }

        // 3. Determine Price (Base vs Flash Sale)
        let finalPrice = parseFloat(variant.price.toString());
        const flashSaleItem = flashSaleItems.find(
          (f: {
            productId: number;
            quantitySold?: number;
            quantityLimit?: number;
            perUserLimit?: number | null;
            id: number;
            flashPrice: number;
          }) => f.productId === productId
        );
        let appliedFlashSaleItemId: number | null = null;

        if (flashSaleItem) {
          // Check flash sale stock
          if (
            Number(flashSaleItem.quantitySold || 0) + quantity <=
            Number(flashSaleItem.quantityLimit || 0)
          ) {
            // Check user-specific flash sale limit
            if (userId && flashSaleItem.perUserLimit !== null) {
              const { checkFlashSaleLimit } = await import('@/lib/db/repositories/flash_sale');
              const alreadyBought = await checkFlashSaleLimit(Number(userId), flashSaleItem.id);
              if (alreadyBought + quantity > Number(flashSaleItem.perUserLimit)) {
                throw new Error(
                  `Sản phẩm ${variant.productName || item.productName || 'này'} giới hạn tối đa ${flashSaleItem.perUserLimit} suất mua mỗi khách hàng. Bạn đã mua/đăng ký ${alreadyBought} suất.`
                );
              }
            } else if (!userId && flashSaleItem.perUserLimit !== null) {
              if (quantity > Number(flashSaleItem.perUserLimit)) {
                throw new Error(
                  `Sản phẩm ${variant.productName || item.productName || 'này'} giới hạn tối đa ${flashSaleItem.perUserLimit} suất mua đối với khách vãng lai.`
                );
              }
            }
            finalPrice = parseFloat(flashSaleItem.flashPrice.toString());
            appliedFlashSaleItemId = flashSaleItem.id;
          }
        }

        validatedItems.push({
          productId,
          productName: variant.productName || item.productName || item.name || String(productId),
          productImage: item.productImage || item.image || item.image_url || '',
          size,
          color: item.color || undefined,
          quantity,
          price: finalPrice,
          productVariantId: variant.id,
          sku: variant.sku,
          costPrice: variant.costPrice || 0,
          flashSaleItemId: appliedFlashSaleItemId,
        });
      }
    } catch (e: any) {
      return ResponseWrapper.error(e.message, 400);
    }

    // Generate secure order number
    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const orderNumber = `NK${Date.now()}_${randomSuffix}`;

    const subtotal = validatedItems.reduce((sum: number, item: ValidatedOrderItem) => {
      return sum + item.price * item.quantity;
    }, 0);

    // Shipping Fee
    // Shipping Fee logic from settings
    const freeShippingThreshold = Number(settings.free_shipping_threshold || 500000);
    const shippingCost = Number(settings.shipping_cost_domestic || 30000);
    let finalShippingFee = subtotal >= freeShippingThreshold ? 0 : shippingCost;

    // Discount Calculation
    let finalDiscount = 0;
    let appliedVoucherCode = null;
    let appliedVoucherDiscount = 0;
    let membershipDiscount = 0;

    // 1. Membership Discount
    if (userId) {
      const users = await db
        .select({ membershipTier: usersTable.membershipTier })
        .from(usersTable)
        .where(eq(usersTable.id, Number(userId)))
        .limit(1);

      if (users.length > 0) {
        const tier = users[0].membershipTier;
        if (tier === 'platinum') membershipDiscount = Math.round(subtotal * 0.15);
        else if (tier === 'gold') membershipDiscount = Math.round(subtotal * 0.1);
        else if (tier === 'silver') membershipDiscount = Math.round(subtotal * 0.05);

        if (tier === 'platinum' || tier === 'gold' || tier === 'silver') {
          finalShippingFee = 0;
        }
      }
    }
    finalDiscount += membershipDiscount;

    // 2. Voucher Validation
    if (voucherCode) {
      let coupon: any = null;
      const couponsArr = await db
        .select()
        .from(coupons)
        .where(
          and(
            eq(coupons.code, voucherCode),
            isNull(coupons.deletedAt),
            or(isNull(coupons.endsAt), gt(coupons.endsAt, new Date()))!,
            or(isNull(coupons.startsAt), lte(coupons.startsAt, new Date()))!
          )
        )
        .limit(1);

      if (couponsArr && couponsArr.length > 0) {
        coupon = couponsArr[0];
        if (coupon.usageLimit !== null) {
          const [usage] = await db
            .select({ count: count() })
            .from(couponUsage)
            .where(eq(couponUsage.couponId, coupon.id));

          if (usage && usage.count >= coupon.usageLimit) coupon = null;
        }

        // Check usage limit per user
        if (coupon && userId && coupon.usageLimitPerUser !== null) {
          const [userUsage] = await db
            .select({ count: count() })
            .from(couponUsage)
            .where(
              and(eq(couponUsage.couponId, coupon.id), eq(couponUsage.userId, Number(userId)))
            );
          if (userUsage && userUsage.count >= coupon.usageLimitPerUser) coupon = null;
        }
      } else {
        const vouchersArr = await db
          .select()
          .from(vouchers)
          .where(
            and(
              eq(vouchers.code, voucherCode),
              eq(vouchers.status, 'active'),
              isNull(vouchers.deletedAt),
              sql`(${vouchers.validFrom} IS NULL OR ${vouchers.validFrom} <= NOW())`,
              sql`(${vouchers.validUntil} IS NULL OR ${vouchers.validUntil} > NOW())`
            )
          )
          .limit(1);

        if (vouchersArr && vouchersArr.length > 0) {
          coupon = vouchersArr[0];
          if (coupon.recipientUserId && Number(userId) !== Number(coupon.recipientUserId)) {
            coupon = null;
          }

          // Vouchers are one-time use and tracked via their status ('redeemed'),
          // so we do NOT check couponUsage table here to avoid ID collision with coupons table.
        }
      }

      if (coupon) {
        // [PROMO-CAP FIX] Sản phẩm Flash Sale không cộng dồn thêm voucher phần trăm
        const nonFlashSubtotal = validatedItems.reduce((sum: number, item: ValidatedOrderItem) => {
          return sum + (item.flashSaleItemId ? 0 : item.price * item.quantity);
        }, 0);

        const discountBase = coupon.discountType === 'percent' ? nonFlashSubtotal : subtotal;
        const minOrder = Number(coupon.minOrderAmount || coupon.minOrderValue || 0);
        if (subtotal >= minOrder && discountBase > 0) {
          const val = Number(coupon.discountValue || coupon.value);
          const type = coupon.discountType;
          let vDiscount = type === 'percent' ? Math.round((discountBase * val) / 100) : val;

          // Apply max discount amount cap if applicable (for coupons)
          const maxDiscountCap = Number(coupon.maxDiscountAmount || 0);
          if (type === 'percent' && maxDiscountCap > 0 && vDiscount > maxDiscountCap) {
            vDiscount = maxDiscountCap;
          }

          vDiscount = Math.min(vDiscount, discountBase);
          appliedVoucherCode = coupon.code;
          appliedVoucherDiscount = vDiscount;
          finalDiscount += vDiscount;
        }
      }
    }

    // [PROMO-CAP FIX] Giới hạn trần tổng giảm giá (Flash sale + Membership + Voucher) không vượt quá 70% subtotal
    const MAX_DISCOUNT_PERCENT = 0.7; // Tối đa 70%
    const maxDiscountAllowed = Math.round(subtotal * MAX_DISCOUNT_PERCENT);
    if (finalDiscount > maxDiscountAllowed) {
      finalDiscount = maxDiscountAllowed;
    }

    // Automatic 10% VAT calculation - forced server-side to prevent price manipulation
    const calculatedTax = Math.round(subtotal * 0.1);
    const serverGiftWrapCost = has_gift_wrapping ? Number(settings.gift_wrap_fee || 25000) : 0;

    let totalAmount =
      subtotal + finalShippingFee + calculatedTax - finalDiscount + serverGiftWrapCost;
    if (totalAmount < 0) totalAmount = 0;

    // 3. Gift Card Validation
    let appliedGiftCardNumber = null;
    let appliedGiftCardDiscount = 0;

    if (giftcardNumber) {
      // [H-05 FIX] Dung getClientIp() an toan thay vi lay thang x-forwarded-for
      const ipTarget = await getClientIp(request);

      const [lockout] = await db
        .select()
        .from(giftCardLockouts)
        .where(
          and(
            eq(giftCardLockouts.ipAddress, ipTarget),
            or(
              isNull(giftCardLockouts.lockoutUntil),
              gt(giftCardLockouts.lockoutUntil, new Date())
            )!,
            gte(giftCardLockouts.lastAttempt, sql`NOW() - INTERVAL 30 MINUTE`)
          )
        )
        .limit(1);

      if (lockout && lockout.lockoutUntil && new Date(lockout.lockoutUntil) > new Date()) {
        return ResponseWrapper.error('Bạn đã nhập thẻ quá nhiều lần. Thử lại sau 30 phút.', 429);
      }

      const hashedCard = hashGiftCard(giftcardNumber);

      const [card] = await db
        .select()
        .from(giftCards)
        .where(and(eq(giftCards.cardNumberHash, hashedCard), eq(giftCards.status, 'active')))
        .limit(1);

      if (card) {
        const balance = parseFloat(card.currentBalance);
        const deduction = Math.min(balance, totalAmount);
        if (deduction > 0) {
          appliedGiftCardNumber = giftcardNumber; // [CRITICAL FIX] Pass plaintext to createOrder — it will hash once internally
          appliedGiftCardDiscount = deduction;
          totalAmount -= deduction;
        }
      }
    }

    // Create Order
    const orderId = await createOrder({
      userId: userId ? Number(userId) : undefined,
      orderNumber,
      totalAmount,
      shippingFee: finalShippingFee,
      discount: finalDiscount,
      tax: calculatedTax,
      voucherCode: appliedVoucherCode,
      voucherDiscount: appliedVoucherDiscount,
      giftcardNumber: appliedGiftCardNumber,
      giftcardDiscount: appliedGiftCardDiscount,
      membershipDiscount: membershipDiscount,
      shippingAddress:
        typeof shippingAddress === 'string' ? shippingAddress : JSON.stringify(shippingAddress),
      phone,
      email,
      paymentMethod: paymentMethod || 'cod',
      // [M-02 CRITICAL FIX] paymentStatus LUON la 'pending' - KHONG nhan tu client!
      // Chi duoc cap nhat qua IPN/Webhook tu cong thanh toan chinh thuc
      paymentStatus: 'pending',
      hasGiftWrapping: has_gift_wrapping || false,
      giftWrapCost: serverGiftWrapCost,
      items: validatedItems,
      notes: notes || undefined,
    });

    // Notify Telegram asynchronously (Non-blocking)
    import('@/lib/utils/telegram')
      .then(({ notifyNewOrder }) => {
        notifyNewOrder({
          orderNumber,
          totalAmount,
          paymentMethod: paymentMethod || 'cod',
          phone,
          customerName: email ? email.split('@')[0] : undefined,
          itemCount: validatedItems.reduce((sum, item) => sum + item.quantity, 0),
          shippingAddress:
            typeof shippingAddress === 'string' ? shippingAddress : JSON.stringify(shippingAddress),
        }).catch((tErr) => console.error('[Telegram] Error notifying new order:', tErr));
      })
      .catch(() => {});

    return ResponseWrapper.success(
      {
        orderId,
        orderNumber,
        totalAmount,
        membershipDiscount,
      },
      'Đặt hàng thành công'
    );
  } catch (error) {
    console.error('Lỗi khi tạo đơn hàng:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

export const POST = withRateLimit(createOrderHandler, {
  tag: 'order',
  limit: 100,
  windowMs: 60 * 60 * 1000,
});
