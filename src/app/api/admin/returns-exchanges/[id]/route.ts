import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { db } from '@/lib/db/drizzle';
import { returnExchangeRequests, returnExchangeItems, users, orders } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('read:returns_exchanges');
    if (!admin) return ResponseWrapper.forbidden();

    const { id: rawId } = await params;
    const id = parseInt(rawId);
    const [req] = await db
      .select({
        id: returnExchangeRequests.id,
        requestCode: returnExchangeRequests.requestCode,
        type: returnExchangeRequests.type,
        status: returnExchangeRequests.status,
        reason: returnExchangeRequests.reason,
        images: returnExchangeRequests.images,
        adminResponse: returnExchangeRequests.adminResponse,
        adminNotes: returnExchangeRequests.adminNotes,
        createdAt: returnExchangeRequests.createdAt,
        updatedAt: returnExchangeRequests.updatedAt,
        orderId: returnExchangeRequests.orderId,
        orderNumber: orders.orderNumber,
        orderTotal: orders.total,
        userName: users.fullName,
        userEmail: users.email,
      })
      .from(returnExchangeRequests)
      .leftJoin(orders, eq(returnExchangeRequests.orderId, orders.id))
      .leftJoin(users, eq(returnExchangeRequests.userId, users.id))
      .where(eq(returnExchangeRequests.id, id))
      .limit(1);

    if (!req) return ResponseWrapper.notFound('Không tìm thấy yêu cầu');

    const items = await db
      .select()
      .from(returnExchangeItems)
      .where(eq(returnExchangeItems.requestId, id));

    return ResponseWrapper.success({ ...req, items });
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi tải chi tiết yêu cầu', error);
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:returns_exchanges');
    if (!admin) return ResponseWrapper.forbidden();

    const { id: rawId } = await params;
    const id = parseInt(rawId);
    const body = await request.json();
    const { status, adminResponse, adminNotes } = body;

    const ALLOWED_STATUSES = new Set(['pending', 'approved', 'rejected', 'completed', 'cancelled']);
    if (status && !ALLOWED_STATUSES.has(status)) {
      return ResponseWrapper.badRequest('Trạng thái đổi/trả không hợp lệ');
    }

    const [existing] = await db
      .select()
      .from(returnExchangeRequests)
      .where(eq(returnExchangeRequests.id, id))
      .limit(1);
    if (!existing) return ResponseWrapper.notFound('Không tìm thấy yêu cầu');

    const updateData: any = { updatedAt: new Date() };
    if (status) updateData.status = status;
    if (adminResponse !== undefined) updateData.adminResponse = adminResponse;
    if (adminNotes !== undefined) updateData.adminNotes = adminNotes;
    updateData.processedByAdminId = admin.userId;

    await db
      .update(returnExchangeRequests)
      .set(updateData)
      .where(eq(returnExchangeRequests.id, id));

    await logAdminAction(
      admin.userId,
      'UPDATE_RMA_STATUS',
      'returns_exchanges',
      id,
      { status: existing.status },
      { status: status || existing.status },
      request
    );

    return ResponseWrapper.success(null, 'Cập nhật thành công');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi cập nhật yêu cầu', error);
  }
}
