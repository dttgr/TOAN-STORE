import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { refundRequests as refundsTable } from '@/lib/db/schema';
import { inArray, and, eq } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function POST(request: NextRequest) {
  try {
    const admin = await checkAdminAuth();
    if (!admin) return ResponseWrapper.unauthorized();

    const body = await request.json();
    const { ids, action, value } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    if (action === 'status') {
      // Only update pending requests
      await db
        .update(refundsTable)
        .set({
          status: value,
          adminResponse: value === 'approved' ? 'Phê duyệt hàng loạt.' : 'Từ chối hàng loạt.',
          updatedAt: new Date(),
        })
        .where(and(inArray(refundsTable.id, ids), eq(refundsTable.status, 'pending')));
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_UPDATE_REFUND_STATUS`,
      'refunds',
      'multiple',
      null,
      { ids, status: value },
      request
    );

    return ResponseWrapper.success(null, 'Bulk update completed');
  } catch (error) {
    console.error('Bulk refund update error:', error);
    return ResponseWrapper.serverError('Error performing bulk update');
  }
}
