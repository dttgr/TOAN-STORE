import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { pageSections } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { invalidateCachePattern } from '@/lib/redis/cache';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:page_content');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền quản lý nội dung trang');

    const { id: idStr } = await params;
    const id = parseInt(idStr);

    const body = await request.json();
    const updates: any = {};
    if (body.display_order !== undefined) updates.displayOrder = body.display_order;
    if (body.is_active !== undefined) updates.isActive = body.is_active ? 1 : 0;
    if (body.title !== undefined) updates.title = body.title;

    await db.update(pageSections).set(updates).where(eq(pageSections.id, id));
    await invalidateCachePattern('page-sections:*');

    await logAdminAction(
      admin.userId,
      'PATCH_PAGE_SECTION',
      'page_sections',
      id,
      null,
      updates,
      request
    );
    return ResponseWrapper.success(null, 'Cập nhật thành công');
  } catch (error) {
    console.error('Error patching page section:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission('write:page_content');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xóa nội dung trang');

    const { id: idStr } = await params;
    const id = parseInt(idStr);

    await db.delete(pageSections).where(eq(pageSections.id, id));
    await invalidateCachePattern('page-sections:*');

    await logAdminAction(
      admin.userId,
      'DELETE_PAGE_SECTION',
      'page_sections',
      id,
      null,
      { id },
      request
    );
    return ResponseWrapper.success(null, 'Xóa thành công');
  } catch (error) {
    console.error('Error deleting page section:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
