import { db } from '../drizzle';
import {
  carts,
  cartItems,
  productVariants,
  products,
  productImages,
  inventory,
  flashSales,
  flashSaleItems,
} from '../schema';
import { eq, and, sql, desc, or, lte, gte, isNull } from 'drizzle-orm';

/** Tổng số lượng tối đa trong một giỏ hàng */
const MAX_CART_TOTAL_QUANTITY = 20;

/**
 * Thêm sản phẩm vào giỏ hàng của user.
 */
export async function addToCart(
  userId: number,
  productId: number,
  size: string,
  quantity: number = 1,
  color?: string
) {
  // Tìm hoặc tạo cart cho user
  const [cart] = await db
    .select({ id: carts.id })
    .from(carts)
    .where(eq(carts.userId, userId))
    .limit(1);

  let cartId: number;
  if (!cart) {
    const [result] = await db.insert(carts).values({ userId });
    cartId = result.insertId;
  } else {
    cartId = cart.id;
  }

  // Find the product variant by size
  let [variant] = size
    ? await db
        .select({
          id: productVariants.id,
          price: productVariants.price,
          size: productVariants.size,
        })
        .from(productVariants)
        .where(and(eq(productVariants.productId, productId), eq(productVariants.size, size)))
        .limit(1)
    : [undefined];

  // If not found by size, fallback to the first variant of this product
  if (!variant) {
    [variant] = await db
      .select({ id: productVariants.id, price: productVariants.price, size: productVariants.size })
      .from(productVariants)
      .where(eq(productVariants.productId, productId))
      .limit(1);
  }

  if (!variant) {
    throw new Error('Sản phẩm chưa có biến thể khả dụng hoặc Size không tồn tại');
  }

  const variantId = variant.id;
  const variantPrice = variant.price;

  // Kiểm tra xem item đã có trong cart chưa
  const [existing] = await db
    .select({ id: cartItems.id, quantity: cartItems.quantity })
    .from(cartItems)
    .where(and(eq(cartItems.cartId, cartId), eq(cartItems.productVariantId, variantId)))
    .limit(1);

  // Kiểm tra giới hạn tổng giỏ hàng (MAX_CART_TOTAL_QUANTITY)
  const [cartTotalRow] = await db
    .select({ total: sql<number>`COALESCE(SUM(${cartItems.quantity}), 0)` })
    .from(cartItems)
    .where(eq(cartItems.cartId, cartId));
  const currentTotalQty = cartTotalRow ? Number(cartTotalRow.total) : 0;
  // Nếu item đã có trong giỏ thì currentTotalQty đã bao gồm currentCartQty rồi
  const currentCartQty = existing ? Number(existing.quantity) : 0;
  const projectedTotal = currentTotalQty + quantity; // thêm mới số lượng
  if (projectedTotal > MAX_CART_TOTAL_QUANTITY) {
    const canAdd = MAX_CART_TOTAL_QUANTITY - currentTotalQty;
    if (canAdd <= 0) {
      throw new Error(
        `Giỏ hàng đã đạt giới hạn tối đa ${MAX_CART_TOTAL_QUANTITY} sản phẩm. Không thể thêm.`
      );
    }
    throw new Error(
      `Giỏ hàng chỉ cho phép tối đa ${MAX_CART_TOTAL_QUANTITY} sản phẩm. Hiện có ${currentTotalQty}, chỉ có thể thêm tối đa ${canAdd} sản phẩm nữa.`
    );
  }

  // Kiểm tra tồn kho: tổng số lượng (đã có trong giỏ + thêm mới) không vượt tồn kho thực tế
  const [inv] = await db
    .select({
      available: sql<number>`COALESCE(${inventory.quantity}, 0) - COALESCE(${inventory.reserved}, 0)`,
      allowBackorder: sql<number>`COALESCE(${inventory.allowBackorder}, 0)`,
    })
    .from(inventory)
    .where(eq(inventory.productVariantId, variantId))
    .limit(1);

  const availableStock = inv ? Number(inv.available) : 0;
  const allowBackorder = inv ? inv.allowBackorder === 1 : false;
  const totalQtyAfterAdd = currentCartQty + quantity;

  if (!allowBackorder && totalQtyAfterAdd > availableStock) {
    const canAdd = availableStock - currentCartQty;
    if (canAdd <= 0) {
      throw new Error(
        `Giỏ hàng đã đạt tối đa tồn kho (${availableStock} sản phẩm). Không thể thêm.`
      );
    }
    throw new Error(
      `Chỉ còn ${availableStock} sản phẩm trong kho, giỏ hàng của bạn đã có ${currentCartQty}. Chỉ có thể thêm tối đa ${canAdd} sản phẩm.`
    );
  }

  if (existing) {
    // Cập nhật số lượng và variant_id nếu chưa có (Drizzle update)
    await db
      .update(cartItems)
      .set({
        quantity: sql`${cartItems.quantity} + ${quantity}`,
        productVariantId: variantId,
        ...(color ? { color } : {}),
      })
      .where(eq(cartItems.id, existing.id));
  } else {
    // Thêm mới
    await db.insert(cartItems).values({
      cartId,
      productId,
      productVariantId: variantId,
      size,
      color: color || null,
      quantity,
      price: variantPrice ? String(variantPrice) : '0',
    });
  }
}

/**
 * Lấy danh sách toàn bộ sản phẩm đang có trong giỏ hàng của User.
 */
export async function getCart(userId: number) {
  // Inventory subquery
  const inventorySubquery = db
    .select({
      productVariantId: inventory.productVariantId,
      quantity: sql<number>`SUM(${inventory.quantity})`.as('quantity'),
      reserved: sql<number>`SUM(${inventory.reserved})`.as('reserved'),
    })
    .from(inventory)
    .groupBy(inventory.productVariantId)
    .as('i');

  const now = new Date();
  const activeFlashSubquery = db
    .select({
      productId: flashSaleItems.productId,
      flashPrice: flashSaleItems.flashPrice,
    })
    .from(flashSaleItems)
    .innerJoin(flashSales, eq(flashSaleItems.flashSaleId, flashSales.id))
    .where(
      and(
        eq(flashSales.isActive, 1),
        lte(flashSales.startTime, now),
        gte(flashSales.endTime, now),
        isNull(flashSales.deletedAt),
        sql`(${flashSaleItems.quantityLimit} IS NULL OR ${flashSaleItems.quantityLimit} = 0 OR ${flashSaleItems.quantitySold} < ${flashSaleItems.quantityLimit})`
      )
    )
    .as('fsi');

  return await db
    .select({
      id: cartItems.id,
      cartId: cartItems.cartId,
      productId: products.id,
      slug: products.slug,
      name: products.name,
      price: sql<string>`COALESCE(fsi.flash_price, ${products.priceCache})`,
      salePrice: products.msrpPrice,
      imageUrl: sql<string>`(SELECT url FROM ${productImages} WHERE product_id = ${products.id} AND is_main = 1 LIMIT 1)`,
      size: cartItems.size,
      color: sql<string>`COALESCE(${cartItems.color}, (SELECT pc.color_name FROM product_colors pc JOIN product_variants pv ON pc.id = pv.color_id WHERE pv.id = ${cartItems.productVariantId} LIMIT 1))`,
      quantity: cartItems.quantity,
      itemPrice: cartItems.price,
      productVariantId: cartItems.productVariantId,
      sku: productVariants.sku,
      stockQuantity: sql<number>`i.quantity`,
      stockReserved: sql<number>`i.reserved`,
      available: sql<number>`COALESCE(i.quantity, 0) - COALESCE(i.reserved, 0)`,
      categoryId: products.categoryId,
    })
    .from(cartItems)
    .innerJoin(carts, eq(cartItems.cartId, carts.id))
    .innerJoin(products, eq(cartItems.productId, products.id))
    .leftJoin(productVariants, eq(cartItems.productVariantId, productVariants.id))
    .leftJoin(inventorySubquery, eq(cartItems.productVariantId, inventorySubquery.productVariantId))
    .leftJoin(activeFlashSubquery, eq(products.id, activeFlashSubquery.productId))
    .where(eq(carts.userId, userId))
    .orderBy(desc(cartItems.addedAt));
}

export async function removeFromCart(cartItemId: number, userId: number) {
  const cartIdSubquery = db.select({ id: carts.id }).from(carts).where(eq(carts.userId, userId));

  await db
    .delete(cartItems)
    .where(and(eq(cartItems.id, cartItemId), sql`${cartItems.cartId} IN (${cartIdSubquery})`));
}

export async function updateCartItemQuantity(cartItemId: number, quantity: number, userId: number) {
  if (quantity <= 0) {
    await removeFromCart(cartItemId, userId);
  } else {
    // 1. Get current cart item to find variant ID and cartId
    const [item] = await db
      .select({ productVariantId: cartItems.productVariantId, cartId: cartItems.cartId })
      .from(cartItems)
      .where(eq(cartItems.id, cartItemId))
      .limit(1);

    if (!item || !item.productVariantId) {
      throw new Error('Sản phẩm không tồn tại trong giỏ hàng');
    }

    // 2. Kiểm tra giới hạn tổng giỏ hàng (MAX_CART_TOTAL_QUANTITY)
    const [cartTotalRow] = await db
      .select({ total: sql<number>`COALESCE(SUM(${cartItems.quantity}), 0)` })
      .from(cartItems)
      .where(and(eq(cartItems.cartId, item.cartId), sql`${cartItems.id} != ${cartItemId}`));
    const otherItemsTotal = cartTotalRow ? Number(cartTotalRow.total) : 0;
    if (otherItemsTotal + quantity > MAX_CART_TOTAL_QUANTITY) {
      throw new Error(
        `Giỏ hàng chỉ cho phép tối đa ${MAX_CART_TOTAL_QUANTITY} sản phẩm. Không thể cập nhật số lượng.`
      );
    }

    // 3. Check stock for this variant
    const [inv] = await db
      .select({
        available: sql<number>`COALESCE(${inventory.quantity}, 0) - COALESCE(${inventory.reserved}, 0)`,
        allowBackorder: sql<number>`COALESCE(${inventory.allowBackorder}, 0)`,
      })
      .from(inventory)
      .where(eq(inventory.productVariantId, item.productVariantId))
      .limit(1);

    const availableStock = inv ? Number(inv.available) : 0;
    const allowBackorder = inv ? inv.allowBackorder === 1 : false;

    if (!allowBackorder && quantity > availableStock) {
      throw new Error(`Không thể cập nhật số lượng. Chỉ còn ${availableStock} sản phẩm trong kho.`);
    }

    const cartIdSubquery = db.select({ id: carts.id }).from(carts).where(eq(carts.userId, userId));

    await db
      .update(cartItems)
      .set({
        quantity,
      })
      .where(and(eq(cartItems.id, cartItemId), sql`${cartItems.cartId} IN (${cartIdSubquery})`));
  }
}

export async function clearCart(userId: number) {
  const cartIdSubquery = db.select({ id: carts.id }).from(carts).where(eq(carts.userId, userId));

  await db.delete(cartItems).where(sql`${cartItems.cartId} IN (${cartIdSubquery})`);
}

/**
 * Thêm hàng loạt sản phẩm vào giỏ hàng (Tối ưu cho Reorder).
 */
export async function bulkAddToCart(
  userId: number,
  items: { productId: number; size: string; quantity: number }[]
) {
  const results = {
    addedCount: 0,
    skippedItems: [] as Array<{ productId: number; size: string; reason: string }>,
  };

  for (const item of items) {
    try {
      await addToCart(userId, item.productId, item.size, item.quantity);
      results.addedCount++;
    } catch (error: unknown) {
      results.skippedItems.push({
        productId: item.productId,
        size: item.size,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return results;
}
