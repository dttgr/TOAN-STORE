import { NextRequest } from 'next/server';
import { reserveStock } from '@/lib/inventory/reservation';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

const MAX_RESERVATION_ITEMS = 50;
const MAX_RESERVATION_QUANTITY = 99;

/**
 * API Đặt chỗ sản phẩm (Inventory Reservation).
 * Mục đích:
 * - Tạm giữ hàng trong kho khi người dùng chuyển đến bước Thanh toán (Checkout).
 * - Tránh tình trạng "Overselling" (Bán quá số lượng thực tế).
 * - Thời gian đặt chỗ mặc định là 15 phút.
 */
async function reserveCartStockHandler(request: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) {
      return ResponseWrapper.unauthorized();
    }
    const body = await request.json();
    const { sessionId, items } = body;

    if (
      typeof sessionId !== 'string' ||
      !/^[A-Za-z0-9:_-]{8,128}$/.test(sessionId) ||
      !items ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > MAX_RESERVATION_ITEMS
    ) {
      return ResponseWrapper.error('Session ID và danh sách sản phẩm là bắt buộc', 400);
    }

    const normalizedItems = items.map((item) => ({
      productVariantId: Number(item.productVariantId),
      quantity: Number(item.quantity),
    }));
    if (
      normalizedItems.some(
        (item) =>
          !Number.isInteger(item.productVariantId) ||
          item.productVariantId <= 0 ||
          !Number.isInteger(item.quantity) ||
          item.quantity <= 0 ||
          item.quantity > MAX_RESERVATION_QUANTITY
      )
    ) {
      return ResponseWrapper.error('Thông tin sản phẩm không hợp lệ', 400);
    }

    const result = await reserveStock(sessionId, normalizedItems);

    if (!result.success) {
      return ResponseWrapper.error(result.message || 'Không thể đặt chỗ sản phẩm', 400, result);
    }

    const responseData = {
      expiresIn: 15 * 60, // 15 minutes in seconds
    };

    return ResponseWrapper.success(responseData, 'Đã đặt chỗ sản phẩm thành công');
  } catch (error) {
    console.error('Reserve stock API error:', error);
    return ResponseWrapper.serverError('Lỗi server khi đặt chỗ sản phẩm', error);
  }
}

export const POST = withRateLimit(reserveCartStockHandler, {
  tag: 'cart_reserve',
  limit: 60,
  windowMs: 15 * 60 * 1000,
});
