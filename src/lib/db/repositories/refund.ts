import { db } from '../drizzle';
import { refundRequests, refunds, users, orders } from '../schema';
import { eq, and, desc, sql, count } from 'drizzle-orm';

/**
 * Repository xử lý Yêu cầu Hoàn tiền (Refund Requests).
 */

export interface RefundRequest {
  id: number;
  orderId: number;
  userId: number;
  amount: number;
  reason: string;
  images: string[];
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  adminResponse?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Tạo mới một yêu cầu hoàn tiền.
 */
export async function createRefundRequest(
  userId: number,
  orderId: number,
  amount: number,
  reason: string,
  images: string[]
): Promise<number> {
  const [result] = await db.insert(refundRequests).values({
    userId,
    orderId,
    amount: String(amount),
    reason,
    images: JSON.stringify(images),
    status: 'pending',
  });
  return result.insertId;
}

export async function getRefundByOrder(orderId: number): Promise<any | null> {
  const [row] = await db
    .select()
    .from(refundRequests)
    .where(eq(refundRequests.orderId, orderId))
    .limit(1);
  return row || null;
}

export async function getRefundById(id: number): Promise<any | null> {
  const [row] = await db
    .select({
      id: refundRequests.id,
      order_id: refundRequests.orderId,
      user_id: refundRequests.userId,
      amount: refundRequests.amount,
      reason: refundRequests.reason,
      images: refundRequests.images,
      status: refundRequests.status,
      admin_response: refundRequests.adminResponse,
      created_at: refundRequests.createdAt,
      updated_at: refundRequests.updatedAt,
      user_name: sql<string>`COALESCE(TRIM(CONCAT(COALESCE(${users.firstName}, ''), ' ', COALESCE(${users.lastName}, ''))), ${users.fullName}, 'User')`,
      user_email: users.email,
      order_number: orders.orderNumber,
    })
    .from(refundRequests)
    .innerJoin(users, eq(refundRequests.userId, users.id))
    .innerJoin(orders, eq(refundRequests.orderId, orders.id))
    .where(eq(refundRequests.id, id))
    .limit(1);
  return row || null;
}

export async function getUserRefunds(userId: number): Promise<any[]> {
  return await db
    .select({
      id: refundRequests.id,
      orderId: refundRequests.orderId,
      reason: refundRequests.reason,
      status: refundRequests.status,
      createdAt: refundRequests.createdAt,
      orderNumber: orders.orderNumber,
    })
    .from(refundRequests)
    .innerJoin(orders, eq(refundRequests.orderId, orders.id))
    .where(eq(refundRequests.userId, userId))
    .orderBy(desc(refundRequests.createdAt));
}

export async function getAllRefunds(
  page: number = 1,
  limit: number = 20,
  status?: string
): Promise<{ refunds: any[]; total: number }> {
  const offset = (page - 1) * limit;
  const conditions = [];
  if (status) {
    conditions.push(eq(refundRequests.status, status as any));
  }

  const baseQuery = db
    .select({
      id: refundRequests.id,
      user_id: refundRequests.userId,
      order_id: refundRequests.orderId,
      amount: refundRequests.amount,
      reason: refundRequests.reason,
      images: refundRequests.images,
      status: refundRequests.status,
      created_at: refundRequests.createdAt,
      user_name: sql<string>`COALESCE(TRIM(CONCAT(COALESCE(${users.firstName}, ''), ' ', COALESCE(${users.lastName}, ''))), ${users.fullName}, 'User')`,
      user_email: users.email,
      order_number: orders.orderNumber,
    })
    .from(refundRequests)
    .innerJoin(users, eq(refundRequests.userId, users.id))
    .innerJoin(orders, eq(refundRequests.orderId, orders.id));

  const countQuery = db
    .select({ total: count() })
    .from(refundRequests)
    .innerJoin(users, eq(refundRequests.userId, users.id))
    .innerJoin(orders, eq(refundRequests.orderId, orders.id));

  if (conditions.length > 0) {
    const whereClause = and(...conditions);
    baseQuery.where(whereClause);
    countQuery.where(whereClause);
  }

  const refundsResult = await baseQuery
    .orderBy(desc(refundRequests.createdAt))
    .limit(limit)
    .offset(offset);

  const [countResult] = await countQuery;

  return {
    refunds: refundsResult,
    total: countResult?.total || 0,
  };
}

/**
 * Cập nhật trạng thái yêu cầu hoàn tiền.
 */
export async function updateRefundStatus(
  id: number,
  status: string,
  response: string
): Promise<boolean> {
  return await db.transaction(async (tx) => {
    const [result] = await tx
      .update(refundRequests)
      .set({
        status: status as any,
        adminResponse: response,
        updatedAt: new Date(),
      })
      .where(and(eq(refundRequests.id, id), eq(refundRequests.status, 'pending')));

    if (result.affectedRows === 0) {
      return false;
    }

    if (status === 'approved') {
      const [request] = await tx
        .select({
          orderId: refundRequests.orderId,
          userId: refundRequests.userId,
          reason: refundRequests.reason,
          amount: refundRequests.amount,
        })
        .from(refundRequests)
        .where(eq(refundRequests.id, id))
        .limit(1);

      if (request) {
        // Guard: Chỉ refund khi đơn hàng chưa ở trạng thái terminal (cancelled/refunded)
        const [order] = await tx
          .select({ orderNumber: orders.orderNumber, status: orders.status })
          .from(orders)
          .where(eq(orders.id, request.orderId))
          .limit(1);

        // Guard: Only block if already fully refunded (terminal refunded state).
        // Allow recording refund log even for cancelled orders (e.g. SePay late-payment refunds).
        if (order && order.status !== 'refunded') {
          // Log to refunds table
          await tx.insert(refunds).values({
            orderId: request.orderId,
            requestId: id,
            amount: request.amount || '0',
            reason: request.reason,
            status: 'completed',
          });

          // Only transition order status to 'refunded' for non-terminal states.
          // Cancelled is a terminal state — we record the refund log but skip status update.
          if (order.status !== 'cancelled') {
            const { updateOrderStatus } = await import('./order');
            await updateOrderStatus(order.orderNumber, 'refunded', tx);
          }
        }

        // Send in-app notification to the customer
        if (request.userId) {
          const { notifications } = await import('../schema');
          const refundAmount = parseFloat(request.amount || '0');
          const formattedAmount = new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
          }).format(refundAmount);

          await tx
            .insert(notifications)
            .values({
              userId: request.userId,
              type: 'order',
              title: 'Yêu cầu hoàn tiền đã được duyệt',
              message: `Yêu cầu hoàn tiền ${formattedAmount} của bạn đã được chấp thuận. Tiền sẽ được hoàn lại trong 3-5 ngày làm việc.`,
              linkUrl: `/orders`,
              isRead: 0,
            })
            .catch(() => {});
        }
      }
    } else if (status === 'rejected') {
      // Notify customer of rejection
      const [request] = await tx
        .select({ userId: refundRequests.userId })
        .from(refundRequests)
        .where(eq(refundRequests.id, id))
        .limit(1);

      if (request?.userId) {
        const { notifications } = await import('../schema');
        await tx
          .insert(notifications)
          .values({
            userId: request.userId,
            type: 'order',
            title: 'Yêu cầu hoàn tiền bị từ chối',
            message: `Yêu cầu hoàn tiền của bạn đã bị từ chối. Lý do: ${response || 'Không đáp ứng điều kiện hoàn tiền'}. Liên hệ hỗ trợ nếu cần thêm thông tin.`,
            linkUrl: `/orders`,
            isRead: 0,
          })
          .catch(() => {});
      }
    }

    return true;
  });
}
