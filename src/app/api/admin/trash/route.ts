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
} from '@/lib/db/schema';
import { isNotNull, desc } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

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
