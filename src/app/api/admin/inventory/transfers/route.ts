import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { InventoryRepository } from '@/lib/db/repositories/inventory';

/**
 * API Lấy danh sách các lệnh điều chuyển hàng hóa giữa các kho.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requirePermission('read:inventory');
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền xem điều chuyển kho');

    const transfers = await InventoryRepository.getTransfers();

    return ResponseWrapper.success({ transfers });
  } catch (error: any) {
    console.error('Get transfers error:', error);
    return ResponseWrapper.serverError('Không thể tải danh sách điều chuyển kho', error);
  }
}

/**
 * API Khởi tạo lệnh điều chuyển hàng hóa.
 * Ràng buộc: Kho nguồn và kho đích phải khác nhau.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requirePermission('write:inventory');
    if (!auth) return ResponseWrapper.forbidden('Bạn không có quyền tạo điều chuyển kho');

    const body = await req.json();
    const { fromWarehouseId, toWarehouseId, productVariantId, quantity, notes } = body;

    if (!fromWarehouseId || !toWarehouseId || !productVariantId || !quantity) {
      return ResponseWrapper.error('Missing required fields', 400);
    }

    if (fromWarehouseId === toWarehouseId) {
      return ResponseWrapper.error('Source and destination warehouses must be different', 400);
    }

    const transferId = await InventoryRepository.createTransferRequest({
      fromWarehouseId,
      toWarehouseId,
      productVariantId,
      quantity,
      notes,
      requestedBy: auth.userId,
    });

    return ResponseWrapper.success({ transferId }, 'Transfer request created', 201);
  } catch (error: any) {
    console.error('Create transfer error:', error);
    return ResponseWrapper.serverError('Không thể tạo yêu cầu điều chuyển kho', error);
  }
}
