import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { getAllRefunds } from '@/lib/db/repositories/refund';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

/**
 * API Lấy danh sách các yêu cầu Hoàn tiền (Refund Requests).
 * Dành cho Admin kiểm duyệt và xử lý tài chính.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:refunds');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem hoàn tiền');
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const status = searchParams.get('status') || undefined;

    const result = await getAllRefunds(page, limit, status);

    return ResponseWrapper.success(result);
  } catch (error: any) {
    console.error('Admin Get Refunds Error:', error);
    return ResponseWrapper.serverError('Lỗi khi tải danh sách hoàn tiền', error);
  }
}
