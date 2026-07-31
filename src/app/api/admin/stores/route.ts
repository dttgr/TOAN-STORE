import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { stores as storesTable, storeHours as storeHoursTable } from '@/lib/db/schema';
import { asc, eq } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

// Slugify helper function
function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/\s+/g, '-') // replace spaces with -
    .replace(/[^\w\-]+/g, '') // remove all non-word chars
    .replace(/\-\-+/g, '-') // replace multiple - with single -
    .replace(/^-+/, '') // trim - from start
    .replace(/-+$/, ''); // trim - from end
}

/**
 * GET /api/admin/stores - List all stores (for administration)
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:stores');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem danh sách cửa hàng');
    }

    const allStores = await db.select().from(storesTable).orderBy(asc(storesTable.id));
    const allHours = await db.select().from(storeHoursTable);

    // Group store hours by storeId
    const data = allStores.map((store) => {
      const hours = allHours
        .filter((h) => h.storeId === store.id)
        .sort((a, b) => a.dayOfWeek - b.dayOfWeek);
      return {
        ...store,
        hours,
      };
    });

    return ResponseWrapper.success(data);
  } catch (error) {
    console.error('Error fetching admin stores:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

/**
 * POST /api/admin/stores - Create new store with opening hours
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:stores');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền tạo cửa hàng mới');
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

    if (!name || !address || !city) {
      return ResponseWrapper.error('Tên, địa chỉ và thành phố là bắt buộc', 400);
    }

    const slug = slugify(name);

    const storeId = await db.transaction(async (tx) => {
      // 1. Insert store
      const [result] = await tx.insert(storesTable).values({
        name,
        slug,
        storeCode: storeCode || null,
        address,
        city,
        state: state || null,
        country: country || 'Vietnam',
        postalCode: postalCode || null,
        phone: phone || null,
        email: email || null,
        latitude: latitude ? String(latitude) : null,
        longitude: longitude ? String(longitude) : null,
        description: description || null,
        features: features ? JSON.stringify(features) : null,
        imageUrl: imageUrl || null,
        isActive: is_active !== undefined ? (is_active ? 1 : 0) : 1,
        openingDate: openingDate ? new Date(openingDate) : null,
      });

      const newId = Number(result.insertId);

      // 2. Insert hours
      if (hours && Array.isArray(hours)) {
        for (const h of hours) {
          await tx.insert(storeHoursTable).values({
            storeId: newId,
            dayOfWeek: Number(h.dayOfWeek),
            openTime: h.isClosed ? null : h.openTime || '08:30:00',
            closeTime: h.isClosed ? null : h.closeTime || '22:00:00',
            isClosed: h.isClosed ? 1 : 0,
          });
        }
      } else {
        // Create default hours if none provided (T2-CN, 08:30 - 22:00)
        for (let i = 0; i <= 6; i++) {
          await tx.insert(storeHoursTable).values({
            storeId: newId,
            dayOfWeek: i,
            openTime: '08:30:00',
            closeTime: '22:00:00',
            isClosed: 0,
          });
        }
      }

      return newId;
    });

    await logAdminAction(
      admin.userId,
      'CREATE_STORE',
      'stores',
      storeId,
      null,
      { name, city, address },
      request
    );

    return ResponseWrapper.success({ id: storeId, name, slug }, 'Thêm cửa hàng thành công', 201);
  } catch (error) {
    console.error('Error creating store:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

/**
 * PUT /api/admin/stores - Quick status toggle from store list view
 */
export async function PUT(request: NextRequest) {
  try {
    const admin = await requirePermission('write:stores');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền cập nhật cửa hàng');
    }

    const body = await request.json();
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return ResponseWrapper.error('ID cửa hàng không hợp lệ', 400);
    }

    const updateData: any = {};
    if (body.is_active !== undefined) {
      updateData.isActive = body.is_active ? 1 : 0;
    }

    if (Object.keys(updateData).length === 0) {
      return ResponseWrapper.error('Không có dữ liệu cập nhật', 400);
    }

    await db.update(storesTable).set(updateData).where(eq(storesTable.id, id));

    await logAdminAction(
      admin.userId,
      'UPDATE_STORE_STATUS',
      'stores',
      id,
      null,
      updateData,
      request
    );

    return ResponseWrapper.success(null, 'Cập nhật trạng thái cửa hàng thành công');
  } catch (error) {
    console.error('Error updating store status:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}
