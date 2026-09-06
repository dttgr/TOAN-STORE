import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { stores as storesTable, storeHours as storeHoursTable } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

// Slugify helper function
function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

/**
 * PUT /api/admin/stores/[id] - Update store with opening hours
 */
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:stores');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền cập nhật cửa hàng');
    }

    const { id: paramId } = await params;
    const id = Number(paramId);
    if (!Number.isInteger(id) || id <= 0) {
      return ResponseWrapper.error('ID cửa hàng không hợp lệ', 400);
    }

    const body = await request.json();
    const {
      name,
      storeCode,
      address,
      city,
      state,
      country,
      postalCode,
      phone,
      email,
      latitude,
      longitude,
      description,
      features,
      imageUrl,
      is_active,
      openingDate,
      hours, // Array of { dayOfWeek, openTime, closeTime, isClosed }
    } = body;

    const updateData: any = {};
    if (name) {
      updateData.name = name;
      updateData.slug = slugify(name);
    }
    if (storeCode !== undefined) updateData.storeCode = storeCode || null;
    if (address) updateData.address = address;
    if (city) updateData.city = city;
    if (state !== undefined) updateData.state = state || null;
    if (country !== undefined) updateData.country = country || 'Vietnam';
    if (postalCode !== undefined) updateData.postalCode = postalCode || null;
    if (phone !== undefined) updateData.phone = phone || null;
    if (email !== undefined) updateData.email = email || null;
    if (latitude !== undefined) updateData.latitude = latitude ? String(latitude) : null;
    if (longitude !== undefined) updateData.longitude = longitude ? String(longitude) : null;
    if (description !== undefined) updateData.description = description || null;
    if (features !== undefined) updateData.features = features ? JSON.stringify(features) : null;
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl || null;
    if (is_active !== undefined) updateData.isActive = is_active ? 1 : 0;
    if (openingDate !== undefined)
      updateData.openingDate = openingDate ? new Date(openingDate) : null;

    if (Object.keys(updateData).length === 0 && !hours) {
      return ResponseWrapper.error('Không có dữ liệu cập nhật', 400);
    }

    await db.transaction(async (tx) => {
      // 1. Update store details
      if (Object.keys(updateData).length > 0) {
        await tx.update(storesTable).set(updateData).where(eq(storesTable.id, id));
      }

      // 2. Update store hours
      if (hours && Array.isArray(hours)) {
        await tx.delete(storeHoursTable).where(eq(storeHoursTable.storeId, id));
        for (const h of hours) {
          await tx.insert(storeHoursTable).values({
            storeId: id,
            dayOfWeek: Number(h.dayOfWeek),
            openTime: h.isClosed ? null : h.openTime || '08:30:00',
            closeTime: h.isClosed ? null : h.closeTime || '22:00:00',
            isClosed: h.isClosed ? 1 : 0,
          });
        }
      }
    });

    await logAdminAction(
      admin.userId,
      'UPDATE_STORE',
      'stores',
      id,
      null,
      { ...updateData, hasHoursUpdate: !!hours },
      request
    );

    return ResponseWrapper.success(null, 'Cập nhật cửa hàng thành công');
  } catch (error) {
    console.error('Error updating store:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

/**
 * DELETE /api/admin/stores/[id] - Delete store
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission('delete:stores');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xóa cửa hàng');
    }

    const { id: paramId } = await params;
    const id = Number(paramId);
    if (!Number.isInteger(id) || id <= 0) {
      return ResponseWrapper.error('ID cửa hàng không hợp lệ', 400);
    }

    await db.transaction(async (tx) => {
      // 1. Delete store hours
      await tx.delete(storeHoursTable).where(eq(storeHoursTable.storeId, id));
      // 2. Soft delete store
      await tx
        .update(storesTable)
        .set({ deletedAt: new Date(), isActive: 0 })
        .where(eq(storesTable.id, id));
    });

    await logAdminAction(
      admin.userId,
      'DELETE_STORE',
      'stores',
      id,
      null,
      { deleted: true },
      request
    );

    return ResponseWrapper.success(null, 'Xóa cửa hàng thành công');
  } catch (error) {
    console.error('Error deleting store:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}
