import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { updateRefundStatus } from '@/lib/db/repositories/refund';
import { ResponseWrapper } from '@/lib/api/api-response';

const BULK_REFUND_STATUSES = ['approved', 'rejected'] as const;

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:refunds');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xử lý hoàn tiền');

    const body = await request.json();
    const { ids, action, value } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    const refundIds = [...new Set(ids.map(Number))].filter((id) => Number.isInteger(id) && id > 0);
    if (refundIds.length !== ids.length || refundIds.length > 200) {
      return ResponseWrapper.badRequest('Danh sách ID hoàn tiền không hợp lệ');
    }

    if (action === 'status') {
      if (!BULK_REFUND_STATUSES.includes(value)) {
        return ResponseWrapper.badRequest('Trạng thái hoàn tiền không hợp lệ');
      }

      const adminResponse = value === 'approved' ? 'Phê duyệt hàng loạt.' : 'Từ chối hàng loạt.';
      for (const id of refundIds) {
        await updateRefundStatus(id, value, adminResponse);
      }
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
      { ids: refundIds, status: value },
      request
    );

    return ResponseWrapper.success(null, 'Bulk update completed');
  } catch (error) {
    console.error('Bulk refund update error:', error);
    return ResponseWrapper.serverError('Error performing bulk update');
  }
}
