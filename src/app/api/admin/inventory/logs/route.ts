import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { getInventoryLogs } from '@/lib/db/repositories/inventory';

/**
 * API Lấy nhật ký biến động kho (Audit Logs).
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission('read:inventory');
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền xem nhật ký kho');

    const { searchParams } = new URL(req.url);
    const inventoryId = searchParams.get('inventoryId')
      ? parseInt(searchParams.get('inventoryId')!)
      : undefined;
    const rawPage = parseInt(searchParams.get('page') || '1');
    const page = Math.max(1, rawPage);
    const rawLimit = parseInt(searchParams.get('limit') || '50');
    const limit = Math.min(Math.max(1, rawLimit), 100);

    const logs = await getInventoryLogs({
      inventoryId,
      page,
      limit,
    });

    return ResponseWrapper.success(logs);
  } catch (error: any) {
    console.error('[API_INVENTORY_LOGS_GET] Error:', error);
    return ResponseWrapper.serverError('Không thể tải nhật ký kho hàng', error);
  }
}
