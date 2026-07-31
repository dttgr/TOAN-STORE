import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { db } from '@/lib/db/drizzle';
import { combos, comboItems, products } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('read:combos');
    if (!admin) return ResponseWrapper.forbidden();

    const { id: rawId } = await params;
    const id = parseInt(rawId);
    const [combo] = await db.select().from(combos).where(eq(combos.id, id)).limit(1);
    if (!combo) return ResponseWrapper.notFound('Không tìm thấy combo');

    const items = await db
      .select({
        id: comboItems.id,
        comboId: comboItems.comboId,
        productId: comboItems.productId,
        isRequired: comboItems.isRequired,
        specialPrice: comboItems.specialPrice,
        quantity: comboItems.quantity,
        sortOrder: comboItems.sortOrder,
        productName: products.name,
      })
      .from(comboItems)
      .leftJoin(products, eq(comboItems.productId, products.id))
      .where(eq(comboItems.comboId, id));

    return ResponseWrapper.success({ ...combo, items });
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi tải combo', error);
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:combos');
    if (!admin) return ResponseWrapper.forbidden();

    const { id: rawId } = await params;
    const id = parseInt(rawId);
    const body = await request.json();
    const {
      name,
      nameEn,
      description,
      descriptionEn,
      discountType,
      discountValue,
      isActive,
      startDate,
      endDate,
      items,
    } = body;

    const [existing] = await db.select().from(combos).where(eq(combos.id, id)).limit(1);
    if (!existing) return ResponseWrapper.notFound();

    const updateData: any = { updatedAt: new Date() };
    if (name !== undefined) updateData.name = name;
    if (nameEn !== undefined) updateData.nameEn = nameEn;
    if (description !== undefined) updateData.description = description;
    if (descriptionEn !== undefined) updateData.descriptionEn = descriptionEn;
    if (discountType !== undefined) updateData.discountType = discountType;
    if (discountValue !== undefined) updateData.discountValue = String(discountValue);
    if (isActive !== undefined) updateData.isActive = isActive ? 1 : 0;
    if (startDate !== undefined) updateData.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) updateData.endDate = endDate ? new Date(endDate) : null;

    await db.update(combos).set(updateData).where(eq(combos.id, id));

    // Re-sync items if provided
    if (items !== undefined) {
      await db.delete(comboItems).where(eq(comboItems.comboId, id));
      if (items.length > 0) {
        await db.insert(comboItems).values(
          items.map((item: any, i: number) => ({
            comboId: id,
            productId: Number(item.productId),
            isRequired: item.isRequired ? 1 : 0,
            specialPrice: item.specialPrice ? String(item.specialPrice) : null,
            quantity: Number(item.quantity) || 1,
            sortOrder: i,
          }))
        );
      }
    }

    await logAdminAction(admin.userId, 'UPDATE_COMBO', 'combos', id, existing, updateData, request);
    return ResponseWrapper.success(null, 'Cập nhật combo thành công');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi cập nhật combo', error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission('delete:combos');
    if (!admin) return ResponseWrapper.forbidden();

    const { id: rawId } = await params;
    const id = parseInt(rawId);
    const [existing] = await db.select().from(combos).where(eq(combos.id, id)).limit(1);
    if (!existing) return ResponseWrapper.notFound();

    await db.delete(comboItems).where(eq(comboItems.comboId, id));
    await db.delete(combos).where(eq(combos.id, id));

    await logAdminAction(admin.userId, 'DELETE_COMBO', 'combos', id, existing, null, request);
    return ResponseWrapper.success(null, 'Đã xóa combo');
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi xóa combo', error);
  }
}
