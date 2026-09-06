import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  categories as categoriesSchema,
  products as productsSchema,
  users as usersSchema,
  adminUsers as adminUsersSchema,
  coupons as couponsSchema,
  vouchers as vouchersSchema,
  flashSales as flashSalesSchema,
  giftCards as giftCardsSchema,
  news as newsSchema,
  productReviews as productReviewsSchema,
  banners as bannersSchema,
  combos as combosSchema,
  faqs as faqsSchema,
  suppliers as suppliersSchema,
  jobPositions as jobPositionsSchema,
  stores as storesSchema,
  warehouses as warehousesSchema,
  brands as brandsSchema,
  purchaseOrders as purchaseOrdersSchema,
  pages as pagesSchema,
} from '@/lib/db/schema';
import { inArray, eq } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

const SCHEMA_MAP: Record<string, any> = {
  categories: categoriesSchema,
  products: productsSchema,
  users: usersSchema,
  staff: adminUsersSchema,
  'promo-codes': couponsSchema,
  vouchers: vouchersSchema,
  'flash-sales': flashSalesSchema,
  'gift-cards': giftCardsSchema,
  news: newsSchema,
  reviews: productReviewsSchema,
  banners: bannersSchema,
  combos: combosSchema,
  faqs: faqsSchema,
  suppliers: suppliersSchema,
  'purchase-orders': purchaseOrdersSchema,
  careers: jobPositionsSchema,
  stores: storesSchema,
  warehouses: warehousesSchema,
  brands: brandsSchema,
  pages: pagesSchema,
};

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:trash');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thao tác trong thùng rác');

    const body = await request.json();
    const { ids, type, action } = body; // action: 'restore' | 'permanent_delete' | 'delete'

    if (!Array.isArray(ids) || ids.length === 0 || !type) {
      return ResponseWrapper.badRequest('Thiếu danh sách IDs hoặc loại đối tượng');
    }

    const targetSchema = SCHEMA_MAP[type];
    if (!targetSchema) {
      return ResponseWrapper.badRequest(`Loại đối tượng ${type} không được hỗ trợ`);
    }

    const numericIds = ids.map((id) => Number(id)).filter(Boolean);

    if (action === 'restore') {
      await db
        .update(targetSchema)
        .set({ deletedAt: null } as any)
        .where(inArray(targetSchema.id, numericIds));

      await logAdminAction(
        admin.userId,
        `RESTORE_TRASH_${type.toUpperCase()}`,
        type,
        numericIds.join(','),
        null,
        { count: numericIds.length },
        request
      );
      return ResponseWrapper.success(null, `Đã khôi phục ${numericIds.length} mục thành công`);
    } else if (action === 'permanent_delete' || action === 'delete') {
      await db.delete(targetSchema).where(inArray(targetSchema.id, numericIds));

      await logAdminAction(
        admin.userId,
        `PERMANENT_DELETE_TRASH_${type.toUpperCase()}`,
        type,
        numericIds.join(','),
        null,
        { count: numericIds.length },
        request
      );
      return ResponseWrapper.success(null, `Đã xóa vĩnh viễn ${numericIds.length} mục thành công`);
    }

    return ResponseWrapper.badRequest('Hành động không hợp lệ');
  } catch (error: any) {
    console.error('Trash Bulk action error:', error);
    return ResponseWrapper.serverError(
      'Có lỗi xảy ra khi thực hiện thao tác hàng loạt trong thùng rác',
      error
    );
  }
}
