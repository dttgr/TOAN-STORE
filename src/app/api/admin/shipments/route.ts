import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { createShipment } from '@/lib/db/repositories/shipment';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { stripHtmlTags } from '@/lib/security/sanitize';

/**
 * POST - Create a new shipment (Fulfillment)
 */
/**
 * API Tạo vận đơn / Lô hàng (Shipment / Fulfillment).
 * Dùng khi Admin bắt đầu đóng gói và giao hàng cho đơn vị vận chuyển.
 * Hệ thống sẽ lưu Mã vận đơn (Tracking Code) và Hãng vận chuyển (Carrier).
 */
async function createShipmentHandler(request: NextRequest) {
  try {
    const admin = await requirePermission('write:orders');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền tạo vận đơn');
    }

    const body = await request.json();
    const {
      order_id,
      orderId,
      warehouse_id,
      warehouseId,
      tracking_code,
      trackingCode,
      carrier,
      items,
    } = body;

    const finalOrderId = order_id || orderId;
    const finalWarehouseId = warehouse_id || warehouseId;
    const finalTrackingCode = stripHtmlTags(String(tracking_code || trackingCode || ''));
    const finalCarrier = stripHtmlTags(String(carrier || ''));

    if (
      !Number.isInteger(Number(finalOrderId)) ||
      Number(finalOrderId) <= 0 ||
      !items ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100
    ) {
      return ResponseWrapper.error('Invalid data', 400);
    }
    if (
      finalWarehouseId &&
      (!Number.isInteger(Number(finalWarehouseId)) || Number(finalWarehouseId) <= 0)
    ) {
      return ResponseWrapper.error('Invalid warehouse', 400);
    }
    if (finalTrackingCode.length > 100 || finalCarrier.length > 100) {
      return ResponseWrapper.error('Tracking code or carrier is too long', 400);
    }
    const sanitizedItems = items.map((item: any) => ({
      orderItemId: Number(item.orderItemId || item.order_item_id),
      quantity: Number(item.quantity),
    }));
    if (
      sanitizedItems.some(
        (item) =>
          !Number.isInteger(item.orderItemId) ||
          item.orderItemId <= 0 ||
          !Number.isInteger(item.quantity) ||
          item.quantity <= 0
      )
    ) {
      return ResponseWrapper.error('Invalid shipment items', 400);
    }

    const shipmentId = await createShipment({
      orderId: Number(finalOrderId),
      warehouseId: finalWarehouseId ? Number(finalWarehouseId) : undefined,
      trackingCode: finalTrackingCode || undefined,
      carrier: finalCarrier || undefined,
      items: sanitizedItems,
    });

    // Log audit
    await logAdminAction(
      admin.userId,
      'create_shipment',
      'shipments',
      shipmentId,
      { orderId: Number(finalOrderId), items: sanitizedItems },
      request as any
    );

    return ResponseWrapper.success({ shipmentId }, 'Shipment created successfully', 201);
  } catch (error: any) {
    console.error('Create shipment error:', error);
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

export const POST = withRateLimit(createShipmentHandler, {
  tag: 'admin_shipments_create',
  limit: 30,
  windowMs: 60 * 60 * 1000,
});
