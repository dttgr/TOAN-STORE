import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  inventory as inventorySchema,
  inventoryLogs,
  productVariants,
  products,
  warehouses,
} from '@/lib/db/schema';
import { eq, and, sql, asc, count, like, or } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logger } from '@/lib/utils/logger';
import { requirePermission } from '@/lib/auth/auth';
import { getSettings } from '@/lib/db/settings';
import { notifyLowStock } from '@/lib/utils/telegram';
import { invalidateCachePattern, invalidateCache } from '@/lib/redis/cache';

export const dynamic = 'force-dynamic';

/**
 * API Lấy danh sách tồn kho tại các chi nhánh/kho hàng.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:inventory');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem tồn kho');

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100); // M2: Cap limit
    const search = searchParams.get('search') || '';
    const warehouseId = searchParams.get('warehouseId');
    const offset = (page - 1) * limit;

    const filters = [];
    if (search) {
      filters.push(
        or(
          like(products.name, `%${search}%`),
          like(products.sku, `%${search}%`),
          like(productVariants.size, `%${search}%`)
        )!
      );
    }
    if (warehouseId) {
      filters.push(eq(inventorySchema.warehouseId, Number(warehouseId)));
    }

    const data = await db
      .select({
        id: inventorySchema.id,
        product_id: products.id,
        product_name: products.name,
        product_sku: products.sku,
        product_slug: products.slug,
        variant_id: productVariants.id,
        variant_size: productVariants.size,
        variant_color: productVariants.colorId,
        quantity: inventorySchema.quantity,
        reserved: inventorySchema.reserved,
        warehouse_name: warehouses.name,
        warehouse_id: inventorySchema.warehouseId,
      })
      .from(inventorySchema)
      .innerJoin(productVariants, eq(inventorySchema.productVariantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .leftJoin(warehouses, eq(inventorySchema.warehouseId, warehouses.id))
      .where(and(...filters))
      .orderBy(products.name)
      .limit(limit)
      .offset(offset);

    const [countResult] = await db
      .select({ total: count() })
      .from(inventorySchema)
      .innerJoin(productVariants, eq(inventorySchema.productVariantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .leftJoin(warehouses, eq(inventorySchema.warehouseId, warehouses.id))
      .where(and(...filters));

    const total = countResult?.total || 0;

    return ResponseWrapper.success(data, undefined, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    logger.error(error, 'Error fetching inventory');
    return ResponseWrapper.serverError('Error fetching inventory');
  }
}

/**
 * API Nhập hàng vào kho (Restock / Initialize).
 * Logic đặc biệt: Khi số lượng tồn kho chuyển từ 0 lên > 0, hệ thống sẽ tự động quét
 * danh sách Wishlist và gửi Email thông báo "Hàng đã về" cho khách hàng đang chờ.
 */
export async function POST(request: Request) {
  try {
    const admin = await requirePermission('write:inventory');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền cập nhật tồn kho');

    const { product_id, size, color, quantity, warehouse_id, reason, notes, inventory_id, mode } =
      await request.json();
    const targetWarehouseId = warehouse_id || 1;
    const adminId = admin.userId;

    // Direct adjustment by Inventory ID
    if (mode === 'adjust' && inventory_id) {
      await db.transaction(async (tx) => {
        const [currentInv] = await tx
          .select({
            id: inventorySchema.id,
            quantity: inventorySchema.quantity,
            reserved: inventorySchema.reserved,
          })
          .from(inventorySchema)
          .where(eq(inventorySchema.id, inventory_id))
          .for('update');

        if (!currentInv) {
          throw new Error('Inventory record not found');
        }

        const newQuantity = (currentInv.quantity || 0) + (quantity || 0);
        if (newQuantity < (currentInv.reserved || 0)) {
          throw new Error(
            `Số lượng tồn kho mới (${newQuantity}) không thể nhỏ hơn lượng hàng đang giữ (${currentInv.reserved || 0})`
          );
        }

        await tx
          .update(inventorySchema)
          .set({ quantity: newQuantity })
          .where(eq(inventorySchema.id, inventory_id));

        await tx.insert(inventoryLogs).values({
          inventoryId: inventory_id,
          adminId: adminId as any,
          quantityChange: quantity || 0,
          reason: reason || 'adjustment',
          notes: notes || null,
        });
      });

      // Lookup product info cho audit log + cache invalidation
      let productInfo: { slug: string; name: string; size: string | null } | null = null;
      try {
        const [inv] = await db
          .select({ slug: products.slug, name: products.name, size: productVariants.size })
          .from(inventorySchema)
          .innerJoin(productVariants, eq(inventorySchema.productVariantId, productVariants.id))
          .innerJoin(products, eq(productVariants.productId, products.id))
          .where(eq(inventorySchema.id, inventory_id))
          .limit(1);
        if (inv) productInfo = inv;
      } catch (e) {
        logger.error(e, 'Product lookup failed after adjust (non-critical)');
      }

      // Audit log — luôn ghi kể cả khi lookup lỗi, dùng fallback nếu không có thông tin
      logAdminAction(
        adminId,
        'ADJUST_INVENTORY',
        'inventory',
        String(inventory_id),
        null,
        {
          productName: productInfo?.name ?? `Inventory ID: ${inventory_id}`,
          size: productInfo?.size ?? 'N/A',
          adjustment: quantity || 0,
          reason: reason || 'adjustment',
          notes: notes || null,
        },
        request
      ).catch(console.error);

      // Cache invalidation (best-effort)
      try {
        if (productInfo?.slug) {
          await invalidateCache(`product:v3:detail:slug:${productInfo.slug}`);
        }
        await invalidateCachePattern('products:list:*');
      } catch (e) {
        logger.error(e, 'Cache invalidation failed after adjust');
      }

      return ResponseWrapper.success(null, 'Inventory adjusted successfully');
    }

    if (!product_id || !size) {
      return ResponseWrapper.error('Product ID and Size are required', 400);
    }

    let variantIdForAlert = inventory_id ? null : null;

    await db.transaction(async (tx) => {
      // 1. Get or Create Variant
      let variantId: number;
      const [existingVariant] = await (
        tx
          .select()
          .from(productVariants)
          .where(
            and(
              eq(productVariants.productId, product_id),
              eq(productVariants.size, size),
              color ? eq(productVariants.colorId, color) : sql`${productVariants.colorId} IS NULL`
            )
          ) as any
      ).for('update');

      if (existingVariant) {
        variantId = existingVariant.id;
      } else {
        const [insertResult] = await tx.insert(productVariants).values({
          productId: product_id,
          size,
          colorId: color || null,
        });
        variantId = (insertResult as any).insertId;
      }

      variantIdForAlert = variantId as any;

      // 2. Update or Create Inventory
      const [existingInv] = await (
        tx
          .select()
          .from(inventorySchema)
          .where(
            and(
              eq(inventorySchema.productVariantId, variantId),
              eq(inventorySchema.warehouseId, targetWarehouseId)
            )
          ) as any
      ).for('update');

      if (existingInv) {
        const oldQty = existingInv.quantity;
        const newQty = oldQty + (quantity || 0);

        await tx
          .update(inventorySchema)
          .set({ quantity: newQty })
          .where(eq(inventorySchema.id, existingInv.id));

        // Log the change
        await tx.insert(inventoryLogs).values({
          inventoryId: existingInv.id,
          adminId: adminId as any,
          quantityChange: quantity || 0,
          reason: reason || 'restock',
          notes: notes || null,
        });

        // RESTOCK TRIGGER (As a follow-up after transaction commit would be better, but we can do it here if careful)
        if (oldQty <= 0 && newQty > 0) {
          // Note: Restock logic remains same, will fire post-transaction if needed or in-transaction if lightweight
          try {
            const product = await tx
              .select()
              .from(products)
              .where(eq(products.id, product_id))
              .then((r) => r[0]);

            if (product) {
              const { wishlists, wishlistItems, users, backInStockSubscriptions } =
                await import('@/lib/db/schema');

              // 1. Notify wishlist users
              const interestedUsers = await tx
                .select({
                  email: users.email,
                  firstName: users.firstName,
                })
                .from(wishlistItems)
                .innerJoin(wishlists, eq(wishlistItems.wishlistId, wishlists.id))
                .innerJoin(users, eq(wishlists.userId, users.id))
                .where(eq(wishlistItems.productId, product.id));

              if (interestedUsers.length > 0) {
                const { sendWishlistRestockEmail } = await import('@/lib/mail/email-templates');
                interestedUsers.forEach((user) => {
                  sendWishlistRestockEmail(
                    user.email,
                    user.firstName || 'Customer',
                    product.name,
                    product.id
                  ).catch(logger.error);
                });
              }

              // 2. Notify back-in-stock subscribers (FIX #20: was missing entirely)
              const backInStockSubs = await tx
                .select({ id: backInStockSubscriptions.id, email: backInStockSubscriptions.email })
                .from(backInStockSubscriptions)
                .where(
                  and(
                    eq(backInStockSubscriptions.productId, product.id),
                    eq(backInStockSubscriptions.status, 'pending'),
                    size ? eq(backInStockSubscriptions.size, size) : sql`1=1`
                  )
                );

              if (backInStockSubs.length > 0) {
                const { sendWishlistRestockEmail } = await import('@/lib/mail/email-templates');
                backInStockSubs.forEach((sub) => {
                  sendWishlistRestockEmail(sub.email, 'Customer', product.name, product.id).catch(
                    logger.error
                  );
                });

                // Mark subscriptions as notified
                const subIds = backInStockSubs.map((s) => s.id);
                await tx
                  .update(backInStockSubscriptions)
                  .set({ status: 'notified', notifiedAt: new Date() })
                  .where(
                    and(
                      eq(backInStockSubscriptions.productId, product.id),
                      eq(backInStockSubscriptions.status, 'pending')
                    )
                  );
              }
            }
          } catch (e) {
            logger.error(e, 'Failed to process restock emails');
          }
        }
      } else {
        const [insertResult] = await tx.insert(inventorySchema).values({
          productVariantId: variantId,
          quantity: quantity || 0,
          warehouseId: targetWarehouseId,
        });
        const newInvId = (insertResult as any).insertId;

        // Log the initialization
        await tx.insert(inventoryLogs).values({
          inventoryId: newInvId,
          adminId: adminId as any,
          quantityChange: quantity || 0,
          reason: 'init',
          notes: notes || 'Initial stock entry',
        });
      }
    });

    // --- AUTOMATION: Low Stock Alert ---
    try {
      const settings = await getSettings();
      if (settings.automation_low_stock_enabled) {
        const threshold = Number(settings.automation_low_stock_threshold || 5);

        // Fetch current stock and details for alert
        const [currentStock] = await db
          .select({
            quantity: inventorySchema.quantity,
            productName: products.name,
            size: productVariants.size,
          })
          .from(inventorySchema)
          .innerJoin(productVariants, eq(inventorySchema.productVariantId, productVariants.id))
          .innerJoin(products, eq(productVariants.productId, products.id))
          .where(
            inventory_id
              ? eq(inventorySchema.id, inventory_id)
              : and(
                  eq(inventorySchema.productVariantId, Number(variantIdForAlert)),
                  eq(inventorySchema.warehouseId, targetWarehouseId)
                )
          )
          .limit(1);

        // Re-fetching properly since we need current state after transaction
        if (currentStock && currentStock.quantity <= threshold) {
          await notifyLowStock({
            productName: currentStock.productName,
            size: currentStock.size || 'N/A',
            currentStock: currentStock.quantity,
            threshold: threshold,
          });
        }
      }
    } catch (e) {
      logger.error(e, 'Failed to process low stock automation');
    }

    // Invalidate Redis cache để trang sản phẩm hiển thị đúng stock ngay lập tức
    try {
      const [productInfo] = await db
        .select({ slug: products.slug })
        .from(products)
        .where(eq(products.id, product_id))
        .limit(1);
      if (productInfo?.slug) {
        await invalidateCache(`product:v3:detail:slug:${productInfo.slug}`);
      }
      await invalidateCachePattern('products:list:*');
      await invalidateCachePattern('search:query:*');
    } catch (e) {
      logger.error(e, 'Cache invalidation failed after inventory update');
    }

    // Audit log for restock/init
    await logAdminAction(
      adminId,
      'UPDATE_INVENTORY',
      'inventory',
      String(product_id),
      null,
      {
        productId: product_id,
        size,
        color: color || null,
        quantity: quantity || 0,
        reason: reason || 'restock',
        notes: notes || null,
      },
      request as any
    ).catch(console.error);

    return ResponseWrapper.success(null, 'Inventory updated successfully');
  } catch (error) {
    logger.error(error, 'Error updating inventory');
    return ResponseWrapper.serverError('Internal server error');
  }
}
