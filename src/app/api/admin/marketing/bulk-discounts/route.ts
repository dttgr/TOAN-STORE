import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import {
  getBulkDiscounts,
  createBulkDiscount,
  updateBulkDiscount,
  deleteBulkDiscount,
  toggleBulkDiscount,
} from '@/lib/db/repositories/bulkDiscount';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { invalidateCachePattern } from '@/lib/redis/cache';

/**
 * API Quản lý giảm giá theo số lượng (Bulk Discounts).
 * Chức năng:
 * - GET: Liệt kê các chương trình giảm giá bán sỉ hiện có.
 * - POST: Tạo mới chính sách giảm giá bán sỉ cho sản phẩm.
 * Bảo mật: Yêu cầu quyền Admin.
 */

export async function GET(req: NextRequest) {
  try {
    const admin = await requirePermission('read:discounts');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem giảm giá sỉ');
    }

    const discounts = await getBulkDiscounts();

    return ResponseWrapper.success(discounts);
  } catch (error: any) {
    console.error('Bulk Discounts GET error:', error);
    return ResponseWrapper.serverError('Lỗi khi tải danh sách giảm giá sỉ', error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requirePermission('write:discounts');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền tạo giảm giá sỉ');
    }

    const body = await req.json();

    if (!body.name || !body.discountPercentage || !body.startTime || !body.endTime) {
      return ResponseWrapper.error(
        'Thiếu thông tin bắt buộc (name, discountPercentage, startTime, endTime)',
        400
      );
    }

    const id = await createBulkDiscount(body);

    // Xóa cache để khách hàng thấy giá mới ngay lập tức
    await invalidateCachePattern('products:list:*');
    await invalidateCachePattern('product:v3:detail:*');

    const result = { id };

    await logAdminAction(
      admin.userId,
      'CREATE_BULK_DISCOUNT',
      'bulk_discounts',
      id,
      null,
      { name: body.name, discountPercentage: body.discountPercentage },
      req
    );

    return ResponseWrapper.success(result, 'Đã tạo chương trình giảm giá sỉ thành công');
  } catch (error: any) {
    console.error('Bulk Discounts POST error:', error);
    return ResponseWrapper.serverError('Lỗi khi tạo giảm giá sỉ', error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requirePermission('write:discounts');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền cập nhật giảm giá sỉ');
    }

    const body = await req.json();
    const { id, isActive } = body;

    if (!id || isActive === undefined) {
      return ResponseWrapper.error('Thiếu thông tin (id, isActive)', 400);
    }

    await toggleBulkDiscount(Number(id), Number(isActive));

    // Xóa cache để hiển thị giá chính xác
    await invalidateCachePattern('products:list:*');
    await invalidateCachePattern('product:v3:detail:*');

    await logAdminAction(
      admin.userId,
      'TOGGLE_BULK_DISCOUNT',
      'bulk_discounts',
      Number(id),
      null,
      { isActive },
      req
    );

    return ResponseWrapper.success(null, 'Đã cập nhật trạng thái giảm giá sỉ');
  } catch (error: any) {
    console.error('Bulk Discounts PATCH error:', error);
    return ResponseWrapper.serverError('Lỗi khi cập nhật trạng thái giảm giá sỉ', error);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requirePermission('write:discounts');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền cập nhật giảm giá sỉ');
    }

    const body = await req.json();
    const { id, name, discountPercentage, categoryId, startTime, endTime } = body;

    if (!id || !name || !discountPercentage || !startTime || !endTime) {
      return ResponseWrapper.error('Thiếu thông tin cập nhật bắt buộc', 400);
    }

    await updateBulkDiscount(Number(id), {
      name,
      discountPercentage: Number(discountPercentage),
      categoryId: categoryId ? Number(categoryId) : null,
      startTime,
      endTime,
    });

    // Xóa cache để hiển thị giá chính xác
    await invalidateCachePattern('products:list:*');
    await invalidateCachePattern('product:v3:detail:*');

    await logAdminAction(
      admin.userId,
      'UPDATE_BULK_DISCOUNT',
      'bulk_discounts',
      Number(id),
      null,
      { name, discountPercentage, categoryId },
      req
    );

    return ResponseWrapper.success(null, 'Đã cập nhật chương trình giảm giá sỉ');
  } catch (error: any) {
    console.error('Bulk Discounts PUT error:', error);
    return ResponseWrapper.serverError('Lỗi khi cập nhật giảm giá sỉ', error);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requirePermission('write:discounts');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xóa giảm giá sỉ');
    }

    const { searchParams } = new URL(req.url);
    let id = searchParams.get('id');

    if (!id) {
      // Thử đọc từ JSON body nếu không có trong query params
      try {
        const body = await req.json();
        id = body.id;
      } catch {}
    }

    if (!id) {
      return ResponseWrapper.error('Thiếu ID chiến dịch giảm giá sỉ', 400);
    }

    await deleteBulkDiscount(Number(id));

    // Xóa cache để hiển thị giá chính xác
    await invalidateCachePattern('products:list:*');
    await invalidateCachePattern('product:v3:detail:*');

    await logAdminAction(
      admin.userId,
      'DELETE_BULK_DISCOUNT',
      'bulk_discounts',
      Number(id),
      null,
      null,
      req
    );

    return ResponseWrapper.success(null, 'Đã xóa chiến dịch giảm giá sỉ thành công');
  } catch (error: any) {
    console.error('Bulk Discounts DELETE error:', error);
    return ResponseWrapper.serverError('Lỗi khi xóa giảm giá sỉ', error);
  }
}
