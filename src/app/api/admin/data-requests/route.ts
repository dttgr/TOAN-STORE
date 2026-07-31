import { NextRequest } from 'next/server';
import { and, count, desc, eq, inArray, like, or } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { dataRequests, users } from '@/lib/db/schema';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

const ADMIN_HANDLED_REQUEST_TYPES = ['delete', 'modify'] as const;
const REQUEST_STATUSES = ['pending', 'processing', 'completed', 'rejected'] as const;

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:data_requests');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem yêu cầu dữ liệu cá nhân');
    }

    const searchParams = request.nextUrl.searchParams;
    const page = Math.max(parseInt(searchParams.get('page') || '1'), 1);
    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '20'), 1), 100);
    const offset = (page - 1) * limit;
    const status = searchParams.get('status');
    const requestType = searchParams.get('type') || searchParams.get('requestType');
    const search = searchParams.get('search')?.trim();

    const filters = [];

    if (status && status !== 'all' && REQUEST_STATUSES.includes(status as any)) {
      filters.push(eq(dataRequests.status, status as any));
    }

    filters.push(inArray(dataRequests.requestType, [...ADMIN_HANDLED_REQUEST_TYPES]));

    if (
      requestType &&
      requestType !== 'all' &&
      ADMIN_HANDLED_REQUEST_TYPES.includes(requestType as any)
    ) {
      filters.push(eq(dataRequests.requestType, requestType as any));
    }

    if (search) {
      filters.push(
        or(
          like(users.email, `%${search}%`),
          like(users.fullName, `%${search}%`),
          like(users.firstName, `%${search}%`),
          like(users.lastName, `%${search}%`),
          like(dataRequests.reason, `%${search}%`)
        )
      );
    }

    const whereClause = filters.length > 0 ? and(...filters) : undefined;

    const requests = await db
      .select({
        id: dataRequests.id,
        userId: dataRequests.userId,
        requestType: dataRequests.requestType,
        status: dataRequests.status,
        reason: dataRequests.reason,
        adminNotes: dataRequests.adminNotes,
        completedAt: dataRequests.completedAt,
        createdAt: dataRequests.createdAt,
        updatedAt: dataRequests.updatedAt,
        userEmail: users.email,
        userName: users.fullName,
        userFirstName: users.firstName,
        userLastName: users.lastName,
      })
      .from(dataRequests)
      .leftJoin(users, eq(dataRequests.userId, users.id))
      .where(whereClause)
      .orderBy(desc(dataRequests.createdAt))
      .limit(limit)
      .offset(offset);

    const [countResult] = await db
      .select({ total: count() })
      .from(dataRequests)
      .leftJoin(users, eq(dataRequests.userId, users.id))
      .where(whereClause);

    const total = countResult?.total || 0;

    return ResponseWrapper.success(requests, undefined, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Error fetching admin data requests:', error);
    return ResponseWrapper.serverError('Không thể tải yêu cầu dữ liệu cá nhân', error);
  }
}
