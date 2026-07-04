import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { processInventoryAlerts } from '@/lib/cron/inventory-alerts';

/**
 * API Kích hoạt quét cảnh báo tồn kho (Inventory Alerts).
 * Dùng để kiểm tra các sản phẩm sắp hết hàng dựa trên ngưỡng cấu hình (Low stock threshold)
 * và chuẩn bị dữ liệu cho Dashboard/Email cảnh báo.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission('read:inventory');
    if (!auth) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem cảnh báo tồn kho');
    }

    const result = await processInventoryAlerts();
    return ResponseWrapper.success(result);
  } catch (error: any) {
    console.error('[API_INVENTORY_ALERTS] Error:', error);
    return ResponseWrapper.serverError('Không thể tải cảnh báo tồn kho', error);
  }
}
