import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { warehouses as warehousesTable } from '@/lib/db/schema';
import { asc, eq } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/warehouses - List all warehouses
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission(['read:warehouses', 'read:inventory']);
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem danh sách kho');
    }

    const warehouses = await db.select().from(warehousesTable).orderBy(asc(warehousesTable.id));

    return ResponseWrapper.success(
      warehouses.map((warehouse) => ({
        ...warehouse,
        location: warehouse.address,
        is_active: warehouse.isActive,
        created_at: warehouse.createdAt,
      }))
    );
  } catch (error) {
    console.error('Error fetching warehouses:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

/**
 * POST /api/admin/warehouses - Create new warehouse
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:warehouses');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền tạo kho mới');
    }

    const body = await request.json();
    const { name, location } = body;

    if (!name) {
      return ResponseWrapper.error('Tên kho là bắt buộc', 400);
    }

    const [result] = await db.insert(warehousesTable).values({
      name,
      address: location || null,
    });
    const insertId = Number(result.insertId);

    await logAdminAction(
      admin.userId,
      'CREATE_WAREHOUSE',
      'warehouses',
      insertId,
      null,
      { name, location },
      request
    );

    return ResponseWrapper.success(
      { id: insertId, name, address: location, location },
      'Thêm kho thành công',
      201
    );
  } catch (error) {
    console.error('Error creating warehouse:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}

/**
 * PUT /api/admin/warehouses - Quick update warehouse status from list view
 */
export async function PUT(request: NextRequest) {
  try {
    const admin = await requirePermission('write:warehouses');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền cập nhật kho');
    }

    const body = await request.json();
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return ResponseWrapper.error('ID kho không hợp lệ', 400);
    }

    const updateData: any = {};
    if (body.is_active !== undefined) {
      updateData.isActive = body.is_active ? 1 : 0;
    }
    if (typeof body.name === 'string' && body.name.trim()) {
      updateData.name = body.name.trim();
    }
    if (typeof body.location === 'string') {
      updateData.address = body.location.trim() || null;
    }

    if (Object.keys(updateData).length === 0) {
      return ResponseWrapper.error('Không có dữ liệu cập nhật', 400);
    }

    await db.update(warehousesTable).set(updateData).where(eq(warehousesTable.id, id));

    await logAdminAction(
      admin.userId,
      'UPDATE_WAREHOUSE',
      'warehouses',
      id,
      null,
      updateData,
      request
    );

    return ResponseWrapper.success(null, 'Cập nhật kho thành công');
  } catch (error) {
    console.error('Error updating warehouse:', error);
    return ResponseWrapper.serverError('Lỗi server nội bộ', error);
  }
}
