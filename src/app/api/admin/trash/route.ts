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
import { isNotNull, desc } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:trash');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem thùng rác');

    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type') || 'categories';

    let data: any[] = [];

    if (type === 'categories') {
      data = await db
        .select({
          id: categoriesSchema.id,
          name: categoriesSchema.name,
          deletedAt: categoriesSchema.deletedAt,
        })
        .from(categoriesSchema)
        .where(isNotNull(categoriesSchema.deletedAt))
        .orderBy(desc(categoriesSchema.deletedAt));
    } else if (type === 'products') {
      data = await db
        .select({
          id: productsSchema.id,
          name: productsSchema.name,
          deletedAt: productsSchema.deletedAt,
        })
        .from(productsSchema)
        .where(isNotNull(productsSchema.deletedAt))
        .orderBy(desc(productsSchema.deletedAt));
    } else if (type === 'users') {
      const rows = await db
        .select({
          id: usersSchema.id,
          name: usersSchema.fullName,
          email: usersSchema.email,
          deletedAt: usersSchema.deletedAt,
        })
        .from(usersSchema)
        .where(isNotNull(usersSchema.deletedAt))
        .orderBy(desc(usersSchema.deletedAt));
      data = rows.map((r) => ({
        id: r.id,
        name: r.name || r.email || `User #${r.id}`,
        deletedAt: r.deletedAt,
      }));
    } else if (type === 'staff') {
      const rows = await db
        .select({
          id: adminUsersSchema.id,
          name: adminUsersSchema.fullName,
          username: adminUsersSchema.username,
          deletedAt: adminUsersSchema.deletedAt,
        })
        .from(adminUsersSchema)
        .where(isNotNull(adminUsersSchema.deletedAt))
        .orderBy(desc(adminUsersSchema.deletedAt));
      data = rows.map((r) => ({
        id: r.id,
        name: r.name || r.username || `Staff #${r.id}`,
        deletedAt: r.deletedAt,
      }));
    } else if (type === 'promo-codes') {
      data = await db
        .select({
          id: couponsSchema.id,
          name: couponsSchema.code,
          deletedAt: couponsSchema.deletedAt,
        })
        .from(couponsSchema)
        .where(isNotNull(couponsSchema.deletedAt))
        .orderBy(desc(couponsSchema.deletedAt));
    } else if (type === 'vouchers') {
      data = await db
        .select({
          id: vouchersSchema.id,
          name: vouchersSchema.code,
          deletedAt: vouchersSchema.deletedAt,
        })
        .from(vouchersSchema)
        .where(isNotNull(vouchersSchema.deletedAt))
        .orderBy(desc(vouchersSchema.deletedAt));
    } else if (type === 'flash-sales') {
      data = await db
        .select({
          id: flashSalesSchema.id,
          name: flashSalesSchema.name,
          deletedAt: flashSalesSchema.deletedAt,
        })
        .from(flashSalesSchema)
        .where(isNotNull(flashSalesSchema.deletedAt))
        .orderBy(desc(flashSalesSchema.deletedAt));
    } else if (type === 'gift-cards') {
      const rows = await db
        .select({
          id: giftCardsSchema.id,
          name: giftCardsSchema.cardNumberLast4,
          deletedAt: giftCardsSchema.deletedAt,
        })
        .from(giftCardsSchema)
        .where(isNotNull(giftCardsSchema.deletedAt))
        .orderBy(desc(giftCardsSchema.deletedAt));
      data = rows.map((r) => ({
        id: r.id,
        name: `Thẻ quà tặng **** ${r.name}`,
        deletedAt: r.deletedAt,
      }));
    } else if (type === 'news') {
      data = await db
        .select({
          id: newsSchema.id,
          name: newsSchema.title,
          deletedAt: newsSchema.deletedAt,
        })
        .from(newsSchema)
        .where(isNotNull(newsSchema.deletedAt))
        .orderBy(desc(newsSchema.deletedAt));
    } else if (type === 'reviews') {
      const rows = await db
        .select({
          id: productReviewsSchema.id,
          name: productReviewsSchema.title,
          authorName: productReviewsSchema.authorName,
          deletedAt: productReviewsSchema.deletedAt,
        })
        .from(productReviewsSchema)
        .where(isNotNull(productReviewsSchema.deletedAt))
        .orderBy(desc(productReviewsSchema.deletedAt));
      data = rows.map((r) => ({
        id: r.id,
        name: r.name || `Đánh giá của ${r.authorName || 'Khách hàng'}`,
        deletedAt: r.deletedAt,
      }));
    } else if (type === 'banners') {
      data = await db
        .select({
          id: bannersSchema.id,
          name: bannersSchema.title,
          deletedAt: bannersSchema.deletedAt,
        })
        .from(bannersSchema)
        .where(isNotNull(bannersSchema.deletedAt))
        .orderBy(desc(bannersSchema.deletedAt));
    } else if (type === 'combos') {
      data = await db
        .select({
          id: combosSchema.id,
          name: combosSchema.name,
          deletedAt: combosSchema.deletedAt,
        })
        .from(combosSchema)
        .where(isNotNull(combosSchema.deletedAt))
        .orderBy(desc(combosSchema.deletedAt));
    } else if (type === 'faqs') {
      data = await db
        .select({
          id: faqsSchema.id,
          name: faqsSchema.question,
          deletedAt: faqsSchema.deletedAt,
        })
        .from(faqsSchema)
        .where(isNotNull(faqsSchema.deletedAt))
        .orderBy(desc(faqsSchema.deletedAt));
    } else if (type === 'suppliers') {
      data = await db
        .select({
          id: suppliersSchema.id,
          name: suppliersSchema.name,
          deletedAt: suppliersSchema.deletedAt,
        })
        .from(suppliersSchema)
        .where(isNotNull(suppliersSchema.deletedAt))
        .orderBy(desc(suppliersSchema.deletedAt));
    } else if (type === 'careers') {
      data = await db
        .select({
          id: jobPositionsSchema.id,
          name: jobPositionsSchema.title,
          deletedAt: jobPositionsSchema.deletedAt,
        })
        .from(jobPositionsSchema)
        .where(isNotNull(jobPositionsSchema.deletedAt))
        .orderBy(desc(jobPositionsSchema.deletedAt));
    } else if (type === 'stores') {
      data = await db
        .select({
          id: storesSchema.id,
          name: storesSchema.name,
          deletedAt: storesSchema.deletedAt,
        })
        .from(storesSchema)
        .where(isNotNull(storesSchema.deletedAt))
        .orderBy(desc(storesSchema.deletedAt));
    } else if (type === 'warehouses') {
      data = await db
        .select({
          id: warehousesSchema.id,
          name: warehousesSchema.name,
          deletedAt: warehousesSchema.deletedAt,
        })
        .from(warehousesSchema)
        .where(isNotNull(warehousesSchema.deletedAt))
        .orderBy(desc(warehousesSchema.deletedAt));
    } else if (type === 'brands') {
      data = await db
        .select({
          id: brandsSchema.id,
          name: brandsSchema.name,
          deletedAt: brandsSchema.deletedAt,
        })
        .from(brandsSchema)
        .where(isNotNull(brandsSchema.deletedAt));
    } else if (type === 'purchase-orders') {
      const rows = await db
        .select({
          id: purchaseOrdersSchema.id,
          poNumber: purchaseOrdersSchema.poNumber,
          deletedAt: purchaseOrdersSchema.deletedAt,
        })
        .from(purchaseOrdersSchema)
        .where(isNotNull(purchaseOrdersSchema.deletedAt))
        .orderBy(desc(purchaseOrdersSchema.deletedAt));
      data = rows.map((r) => ({ id: r.id, name: `PO #${r.poNumber}`, deletedAt: r.deletedAt }));
    } else if (type === 'pages') {
      data = await db
        .select({
          id: pagesSchema.id,
          name: pagesSchema.title,
          deletedAt: pagesSchema.deletedAt,
        })
        .from(pagesSchema)
        .where(isNotNull(pagesSchema.deletedAt))
        .orderBy(desc(pagesSchema.deletedAt));
    }

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('Trash GET error:', error);
    return NextResponse.json(
      { success: false, message: 'Có lỗi xảy ra khi tải dữ liệu thùng rác' },
      { status: 500 }
    );
  }
}
