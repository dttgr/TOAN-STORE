import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  products as productsTable,
  wishlistItems,
  wishlists as wishlistsTable,
  productImages,
  users as usersTable,
} from '@/lib/db/schema';
import { eq, and, sql, desc, count, countDistinct, like, or } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

/**
 * GET - Thống kê Wishlist (Danh sách mong muốn) với thông tin khách hàng & kho hàng.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:wishlist');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem danh sách wishlist');
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const search = searchParams.get('search')?.trim();
    const offset = (page - 1) * limit;

    const productFilters = [];
    if (search) {
      productFilters.push(
        or(like(productsTable.name, `%${search}%`), like(productsTable.sku, `%${search}%`))!
      );
    }

    // 1. Get wishlist items ranking with price and total stock sum
    const data = await db
      .select({
        id: productsTable.id,
        name: productsTable.name,
        sku: productsTable.sku,
        price: productsTable.priceCache,
        image_url: sql<string>`(SELECT ${productImages.url} FROM ${productImages} WHERE ${productImages.productId} = ${productsTable.id} ORDER BY ${productImages.isMain} DESC, ${productImages.position} ASC LIMIT 1)`,
        wishlist_count: count(wishlistItems.id),
        unique_users: countDistinct(wishlistsTable.userId),
        total_stock: sql<number>`COALESCE((SELECT SUM(inv.quantity) FROM inventory inv INNER JOIN product_variants pv ON inv.product_variant_id = pv.id WHERE pv.product_id = ${productsTable.id}), 0)`,
      })
      .from(productsTable)
      .innerJoin(wishlistItems, eq(productsTable.id, wishlistItems.productId))
      .innerJoin(wishlistsTable, eq(wishlistItems.wishlistId, wishlistsTable.id))
      .where(productFilters.length > 0 ? and(...productFilters) : undefined)
      .groupBy(productsTable.id)
      .orderBy(desc(count(wishlistItems.id)))
      .limit(limit)
      .offset(offset);

    // 2. Get total products wishlisted
    const [countRow] = await db
      .select({ total: countDistinct(wishlistItems.productId) })
      .from(wishlistItems);
    const totalProductsWishlisted = countRow?.total || 0;

    // 3. Get Summary stats
    const [totalWishlists] = await db.select({ val: count() }).from(wishlistsTable);
    const [totalWishlistItems] = await db.select({ val: count() }).from(wishlistItems);
    const [totalUsersWithWishlist] = await db
      .select({ val: countDistinct(wishlistsTable.userId) })
      .from(wishlistsTable);

    const summary = {
      total_wishlists: totalWishlists?.val || 0,
      total_wishlist_items: totalWishlistItems?.val || 0,
      total_users_with_wishlist: totalUsersWithWishlist?.val || 0,
    };

    // 4. Get latest wishlists with user details - ordered by latest item activity
    const wishlists = await db
      .select({
        id: wishlistsTable.id,
        user_id: wishlistsTable.userId,
        name: wishlistsTable.name,
        is_default: wishlistsTable.isDefault,
        created_at: wishlistsTable.createdAt,
        updated_at: sql<string>`COALESCE(MAX(${wishlistItems.addedAt}), ${wishlistsTable.createdAt})`,
        item_count: count(wishlistItems.id),
        user_name: usersTable.fullName,
        user_email: usersTable.email,
        membership_tier: usersTable.membershipTier,
      })
      .from(wishlistsTable)
      .leftJoin(wishlistItems, eq(wishlistsTable.id, wishlistItems.wishlistId))
      .leftJoin(usersTable, eq(wishlistsTable.userId, usersTable.id))
      .groupBy(wishlistsTable.id)
      .orderBy(desc(sql`COALESCE(MAX(${wishlistItems.addedAt}), ${wishlistsTable.createdAt})`))
      .limit(50);

    const result = {
      items: data,
      wishlists,
      summary,
      pagination: {
        page,
        limit,
        total: totalProductsWishlisted,
        totalPages: Math.ceil(totalProductsWishlisted / limit),
      },
    };

    return ResponseWrapper.success(result);
  } catch (error) {
    console.error('Error fetching wishlist stats:', error);
    return ResponseWrapper.serverError('Internal server error', error);
  }
}
