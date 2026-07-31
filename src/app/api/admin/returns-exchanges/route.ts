import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { db } from '@/lib/db/drizzle';
import { returnExchangeRequests, returnExchangeItems, users, orders } from '@/lib/db/schema';
import { eq, desc, and, or, like, sql } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:returns_exchanges');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem yêu cầu đổi/trả');

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const search = searchParams.get('search');
    const offset = (page - 1) * limit;

    const filters: any[] = [];
    if (status) filters.push(eq(returnExchangeRequests.status, status as any));
    if (type) filters.push(eq(returnExchangeRequests.type, type as any));
    if (search) {
      filters.push(
        or(
          like(returnExchangeRequests.requestCode, `%${search}%`),
          like(users.fullName, `%${search}%`),
          like(orders.orderNumber, `%${search}%`)
        )!
      );
    }

    const data = await db
      .select({
        id: returnExchangeRequests.id,
        requestCode: returnExchangeRequests.requestCode,
        type: returnExchangeRequests.type,
        status: returnExchangeRequests.status,
        reason: returnExchangeRequests.reason,
        adminResponse: returnExchangeRequests.adminResponse,
        createdAt: returnExchangeRequests.createdAt,
        updatedAt: returnExchangeRequests.updatedAt,
        orderId: returnExchangeRequests.orderId,
        userId: returnExchangeRequests.userId,
        orderNumber: orders.orderNumber,
        orderTotal: orders.total,
        userName: users.fullName,
        userEmail: users.email,
      })
      .from(returnExchangeRequests)
      .leftJoin(orders, eq(returnExchangeRequests.orderId, orders.id))
      .leftJoin(users, eq(returnExchangeRequests.userId, users.id))
      .where(filters.length > 0 ? and(...filters) : undefined)
      .orderBy(desc(returnExchangeRequests.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(returnExchangeRequests)
      .leftJoin(orders, eq(returnExchangeRequests.orderId, orders.id))
      .leftJoin(users, eq(returnExchangeRequests.userId, users.id))
      .where(filters.length > 0 ? and(...filters) : undefined);

    return ResponseWrapper.success({ requests: data }, undefined, 200, {
      page,
      limit,
      total: Number(total),
      totalPages: Math.ceil(Number(total) / limit),
    });
  } catch (error: any) {
    console.error('Admin GET Returns-Exchanges Error:', error);
    return ResponseWrapper.serverError('Lỗi khi tải danh sách đổi/trả', error);
  }
}

export async function POST(request: NextRequest) {
  // Admin creates RMA on behalf of customer
  try {
    const admin = await requirePermission('write:returns_exchanges');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền tạo yêu cầu đổi/trả');

    const body = await request.json();
    const { orderId, userId, type, reason, items } = body;

    if (!orderId || !userId || !type || !reason || !items?.length) {
      return ResponseWrapper.badRequest(
        'Thiếu thông tin bắt buộc (orderId, userId, type, reason, items)'
      );
    }

    // Generate unique request code
    const code = `RMA-${Date.now().toString().slice(-8)}`;

    const [result] = await db.insert(returnExchangeRequests).values({
      requestCode: code,
      orderId: Number(orderId),
      userId: Number(userId),
      type,
      status: 'approved', // admin-created starts as approved
      reason,
      processedByAdminId: admin.userId,
    });

    const requestId = (result as any).insertId;

    // Insert line items
    if (items?.length > 0) {
      await db.insert(returnExchangeItems).values(
        items.map((item: any) => ({
          requestId,
          originalVariantId: Number(item.originalVariantId),
          quantity: Number(item.quantity) || 1,
          replacementVariantId: item.replacementVariantId
            ? Number(item.replacementVariantId)
            : null,
        }))
      );
    }

    await logAdminAction(
      admin.userId,
      'CREATE_RMA',
      'returns_exchanges',
      requestId,
      null,
      { code, orderId, type },
      request
    );

    return ResponseWrapper.success(
      { id: requestId, requestCode: code },
      'Tạo yêu cầu đổi/trả thành công',
      201
    );
  } catch (error: any) {
    console.error('Admin POST Returns-Exchanges Error:', error);
    return ResponseWrapper.serverError('Lỗi khi tạo yêu cầu đổi/trả', error);
  }
}
