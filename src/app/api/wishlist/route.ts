import { db } from '@/lib/db/drizzle';
import { cartItems as cartItemsTable, carts as cartsTable } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { addToWishlist, getWishlist, removeFromWishlist } from '@/lib/db/repositories/wishlist';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

const WishlistSchema = z.object({
  productId: z.coerce.number().int().positive('productId phải là số nguyên dương'),
});

// GET - Lấy wishlist
export async function GET(request: Request) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const userId = Number(session.userId);

    const wishlist = await getWishlist(userId);
    return ResponseWrapper.success(wishlist);
  } catch (error) {
    console.error('Lỗi lấy wishlist:', error);
    return ResponseWrapper.serverError('Lỗi khi lấy wishlist', error);
  }
}

// POST - Thêm vào wishlist
async function addWishlistHandler(request: Request) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const userId = Number(session.userId);

    const body = await request.json();
    const parsed = WishlistSchema.safeParse(body);
    if (!parsed.success) {
      return ResponseWrapper.error(parsed.error.issues.map((e) => e.message).join(', '), 400);
    }

    await addToWishlist(userId, parsed.data.productId);
    return ResponseWrapper.success(null, 'Đã thêm vào danh sách yêu thích');
  } catch (error) {
    console.error('Lỗi thêm vào wishlist:', error);
    return ResponseWrapper.serverError('Lỗi khi thêm vào wishlist', error);
  }
}

// DELETE - Xóa khỏi wishlist
async function deleteWishlistHandler(request: Request) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const userId = Number(session.userId);

    const { searchParams } = new URL(request.url);
    const parsed = WishlistSchema.safeParse({ productId: searchParams.get('productId') });
    if (!parsed.success) {
      return ResponseWrapper.error('Thiếu hoặc productId không hợp lệ', 400);
    }

    await removeFromWishlist(userId, parsed.data.productId);
    return ResponseWrapper.success(null, 'Đã xóa khỏi danh sách yêu thích');
  } catch (error) {
    console.error('Lỗi xóa khỏi wishlist:', error);
    return ResponseWrapper.serverError('Lỗi khi xóa khỏi wishlist', error);
  }
}

export const POST = withRateLimit(addWishlistHandler, {
  tag: 'wishlist_write',
  limit: 60,
  windowMs: 15 * 60 * 1000,
});

export const DELETE = withRateLimit(deleteWishlistHandler, {
  tag: 'wishlist_write',
  limit: 60,
  windowMs: 15 * 60 * 1000,
});
