import { NextRequest } from 'next/server';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { dataRequests } from '@/lib/db/schema';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { stripHtmlTags } from '@/lib/security/sanitize';

const REQUEST_TYPES = ['delete', 'modify'] as const;
type DataRequestType = (typeof REQUEST_TYPES)[number];

async function getDataRequestsHandler() {
  try {
    const session = await verifyAuth();
    if (!session) return ResponseWrapper.unauthorized();

    const userId = Number(session.userId);
    const requests = await db
      .select({
        id: dataRequests.id,
        requestType: dataRequests.requestType,
        status: dataRequests.status,
        reason: dataRequests.reason,
        adminNotes: dataRequests.adminNotes,
        completedAt: dataRequests.completedAt,
        createdAt: dataRequests.createdAt,
        updatedAt: dataRequests.updatedAt,
      })
      .from(dataRequests)
      .where(
        and(eq(dataRequests.userId, userId), inArray(dataRequests.requestType, [...REQUEST_TYPES]))
      )
      .orderBy(desc(dataRequests.createdAt));

    return ResponseWrapper.success(requests);
  } catch (error) {
    console.error('Error fetching account data requests:', error);
    return ResponseWrapper.serverError('Không thể tải danh sách yêu cầu dữ liệu', error);
  }
}

async function createDataRequestHandler(request: NextRequest) {
  try {
    const session = await verifyAuth();
    if (!session) return ResponseWrapper.unauthorized();

    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    const requestType = body.requestType || body.request_type;
    if (!REQUEST_TYPES.includes(requestType)) {
      return ResponseWrapper.badRequest(
        requestType === 'export'
          ? 'Xuất dữ liệu đã được xử lý tự động bằng nút "Xuất dữ liệu cá nhân (JSON)".'
          : 'Loại yêu cầu dữ liệu không hợp lệ'
      );
    }

    const rawReason = typeof body.reason === 'string' ? body.reason : '';
    const reason = stripHtmlTags(rawReason).slice(0, 1000);
    const userId = Number(session.userId);

    const [activeRequest] = await db
      .select({ id: dataRequests.id })
      .from(dataRequests)
      .where(
        and(
          eq(dataRequests.userId, userId),
          eq(dataRequests.requestType, requestType as DataRequestType),
          inArray(dataRequests.status, ['pending', 'processing'])
        )
      )
      .limit(1);

    if (activeRequest) {
      return ResponseWrapper.error(
        'Bạn đã có yêu cầu cùng loại đang chờ xử lý. Vui lòng đợi admin phản hồi.',
        409
      );
    }

    const [result] = await db.insert(dataRequests).values({
      userId,
      requestType: requestType as DataRequestType,
      reason: reason || null,
      status: 'pending',
    });

    return ResponseWrapper.success(
      { id: (result as any).insertId },
      'Đã gửi yêu cầu dữ liệu. Admin sẽ xử lý trong thời gian sớm nhất.',
      201
    );
  } catch (error) {
    console.error('Error creating account data request:', error);
    return ResponseWrapper.serverError('Không thể gửi yêu cầu dữ liệu', error);
  }
}

export const GET = withRateLimit(getDataRequestsHandler, {
  tag: 'account_data_requests_read',
  limit: 60,
  windowMs: 60 * 1000,
});

export const POST = withRateLimit(createDataRequestHandler, {
  tag: 'account_data_requests_create',
  limit: 5,
  windowMs: 60 * 60 * 1000,
});
