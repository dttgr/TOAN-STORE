import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { orders as ordersTable } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { updateOrderStatus } from '@/lib/db/repositories/order';
import { ResponseWrapper } from '@/lib/api/api-response';

const ORDER_STATUSES = [
  'pending',
  'pending_payment_confirmation',
  'payment_received',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const;

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:orders');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền cập nhật đơn hàng');

    const body = await request.json();
    const { ids, action, value } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    const orderIds = [...new Set(ids.map(Number))].filter((id) => Number.isInteger(id) && id > 0);
    if (orderIds.length !== ids.length || orderIds.length > 200) {
      return ResponseWrapper.badRequest('Danh sách ID đơn hàng không hợp lệ');
    }

    if (action === 'status') {
      if (!ORDER_STATUSES.includes(value)) {
        return ResponseWrapper.badRequest('Trạng thái đơn hàng không hợp lệ');
      }

      const targetOrders = await db
        .select({ orderNumber: ordersTable.orderNumber })
        .from(ordersTable)
        .where(inArray(ordersTable.id, orderIds));

      const failed: Array<{ orderNumber: string; reason: string }> = [];
      for (const order of targetOrders) {
        try {
          await updateOrderStatus(order.orderNumber, value);
        } catch (error) {
          failed.push({
            orderNumber: order.orderNumber,
            reason: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      if (failed.length > 0) {
        return ResponseWrapper.error('Một số đơn hàng không thể cập nhật trạng thái', 400, {
          failed,
        });
      }
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_UPDATE_ORDER_STATUS`,
      'orders',
      'multiple',
      null,
      { ids: orderIds, status: value },
      request
    );

    return ResponseWrapper.success(null, 'Bulk update completed');
  } catch (error) {
    console.error('Bulk order update error:', error);
    return ResponseWrapper.serverError('Error performing bulk update');
  }
}
