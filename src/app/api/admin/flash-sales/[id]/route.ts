import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { flashSales as flashSalesTable, flashSaleItems, products } from '@/lib/db/schema';
import { eq, and, isNull, ne, lt, gt } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { invalidateCache } from '@/lib/redis/cache';
import { parseVietnamDateTime } from '@/lib/utils/date-utils';

/**
 * GET - Get individual flash sale detail for admin
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('read:flash_sales');
    if (!admin) {
      return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
    }

    const { id: idStr } = await params;
    const id = parseInt(idStr);

    const [flashSale] = await db
      .select()
      .from(flashSalesTable)
      .where(and(eq(flashSalesTable.id, id), isNull(flashSalesTable.deletedAt)))
      .limit(1);

    if (!flashSale) {
      return NextResponse.json(
        { success: false, message: 'Flash sale not found' },
        { status: 404 }
      );
    }

    const items = await db
      .select({
        id: flashSaleItems.id,
        flash_sale_id: flashSaleItems.flashSaleId,
        product_id: flashSaleItems.productId,
        flash_price: flashSaleItems.flashPrice,
        quantity_limit: flashSaleItems.quantityLimit,
        quantity_sold: flashSaleItems.quantitySold,
        discount_percentage: flashSaleItems.discountPercentage,
        product_name: products.name,
        product_sku: products.sku,
      })
      .from(flashSaleItems)
      .innerJoin(products, eq(flashSaleItems.productId, products.id))
      .where(eq(flashSaleItems.flashSaleId, id));

    return NextResponse.json({
      success: true,
      data: {
        id: flashSale.id,
        name: flashSale.name,
        description: flashSale.description,
        start_time: flashSale.startTime,
        end_time: flashSale.endTime,
        is_active: flashSale.isActive,
        created_at: flashSale.createdAt,
        updated_at: flashSale.updatedAt,
        items,
      },
    });
  } catch (error) {
    console.error('Get flash sale error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PATCH - Update flash sale
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:flash_sales');
    if (!admin) {
      return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
    }

    const { id: idStr } = await params;
    const id = parseInt(idStr);
    const body = await request.json();
    const { name, description, startTime, endTime, isActive } = body;

    const setValues: any = {};
    if (name !== undefined) setValues.name = name;
    if (description !== undefined) setValues.description = description;
    if (startTime !== undefined)
      setValues.startTime = parseVietnamDateTime(startTime) || new Date();
    if (endTime !== undefined) setValues.endTime = parseVietnamDateTime(endTime) || new Date();
    if (isActive !== undefined) setValues.isActive = isActive ? 1 : 0;

    if (Object.keys(setValues).length === 0) {
      return NextResponse.json({ success: false, message: 'No fields to update' }, { status: 400 });
    }

    // BIZ-03: Kiểm tra chương trình tồn tại và chống overlap thời gian
    const [existing] = await db
      .select()
      .from(flashSalesTable)
      .where(and(eq(flashSalesTable.id, id), isNull(flashSalesTable.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Flash sale not found' },
        { status: 404 }
      );
    }

    const effectiveStart = setValues.startTime || existing.startTime;
    const effectiveEnd = setValues.endTime || existing.endTime;
    const effectiveIsActive =
      setValues.isActive !== undefined ? setValues.isActive : existing.isActive;

    if (effectiveStart && effectiveEnd && effectiveStart >= effectiveEnd) {
      return NextResponse.json(
        { success: false, message: 'Thời gian kết thúc phải sau thời gian bắt đầu' },
        { status: 400 }
      );
    }

    if (effectiveIsActive === 1 && effectiveStart && effectiveEnd) {
      const [overlap] = await db
        .select({ id: flashSalesTable.id, name: flashSalesTable.name })
        .from(flashSalesTable)
        .where(
          and(
            isNull(flashSalesTable.deletedAt),
            eq(flashSalesTable.isActive, 1),
            ne(flashSalesTable.id, id),
            lt(flashSalesTable.startTime, effectiveEnd),
            gt(flashSalesTable.endTime, effectiveStart)
          )
        )
        .limit(1);

      if (overlap) {
        return NextResponse.json(
          {
            success: false,
            message: `Thời gian Flash Sale bị trùng với chương trình: "${overlap.name}" (ID: ${overlap.id}). Vui lòng điều chỉnh lại thời gian.`,
          },
          { status: 409 }
        );
      }
    }

    setValues.updatedAt = new Date();

    await db.update(flashSalesTable).set(setValues).where(eq(flashSalesTable.id, id));

    // Log audit
    await logAdminAction(
      admin.userId,
      'update_flash_sale',
      'flash_sales',
      id,
      null,
      { name, isActive },
      request
    );

    // Invalidate active flash sale cache
    await invalidateCache('flash-sale:active');

    return NextResponse.json({ success: true, message: 'Flash sale updated' });
  } catch (error) {
    console.error('Update flash sale error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE - Delete flash sale
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission('delete:flash_sales');
    if (!admin) {
      return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
    }

    const { id: idStr } = await params;
    const id = parseInt(idStr);

    await db
      .update(flashSalesTable)
      .set({ deletedAt: new Date() })
      .where(eq(flashSalesTable.id, id));

    // Log audit
    await logAdminAction(
      admin.userId,
      'soft_delete_flash_sale',
      'flash_sales',
      id,
      null,
      null,
      request
    );

    // Invalidate active flash sale cache
    await invalidateCache('flash-sale:active');

    return NextResponse.json({ success: true, message: 'Flash sale deleted' });
  } catch (error) {
    console.error('Delete flash sale error:', error);
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 });
  }
}
