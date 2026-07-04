import { db } from '@/lib/db/drizzle';
import { cartItems as cartItemsTable, carts as cartsTable } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { addToWishlist, getWishlist, removeFromWishlist } from '@/lib/db/repositories/wishlist';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

function parseProductId(value: unknown) {
  const productId = Number(value);
  return Number.isInteger(productId) && productId > 0 ? productId : null;
}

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

    const { productId } = await request.json();
    const parsedProductId = parseProductId(productId);

    if (!parsedProductId) {
      return ResponseWrapper.error('Thiếu productId', 400);
    }

    await addToWishlist(userId, parsedProductId);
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
    const productId = parseProductId(searchParams.get('productId'));

    if (!productId) {
      return ResponseWrapper.error('Thiếu productId', 400);
    }

    await removeFromWishlist(userId, productId);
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
