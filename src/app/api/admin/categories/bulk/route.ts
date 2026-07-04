import { NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { categories as categoriesSchema } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';

export async function POST(req: Request) {
  try {
    const admin = await requirePermission('write:categories');
    if (!admin) {
      return NextResponse.json({ success: false, message: 'Forbidden' }, { status: 403 });
    }

    const { ids, action } = await req.json();

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ success: false, message: 'No IDs provided' }, { status: 400 });
    }

    const categoryIds = [...new Set(ids.map(Number))].filter(
      (id) => Number.isInteger(id) && id > 0
    );
    if (categoryIds.length !== ids.length || categoryIds.length > 500) {
      return NextResponse.json(
        { success: false, message: 'Danh sách ID danh mục không hợp lệ' },
        { status: 400 }
      );
    }

    if (action === 'delete') {
      // Soft delete
      await db
        .update(categoriesSchema)
        .set({ deletedAt: new Date() })
        .where(inArray(categoriesSchema.id, categoryIds));

      await logAdminAction(
        admin.userId,
        'CATEGORIES_BULK_DELETE',
        'categories',
        categoryIds.join(','),
        { ids: categoryIds }
      );
    } else if (action === 'activate') {
      await db
        .update(categoriesSchema)
        .set({ isActive: 1 })
        .where(inArray(categoriesSchema.id, categoryIds));
    } else if (action === 'deactivate') {
      await db
        .update(categoriesSchema)
        .set({ isActive: 0 })
        .where(inArray(categoriesSchema.id, categoryIds));
    } else if (action === 'restore') {
      // Restore from trash
      await db
        .update(categoriesSchema)
        .set({ deletedAt: null })
        .where(inArray(categoriesSchema.id, categoryIds));

      await logAdminAction(
        admin.userId,
        'CATEGORIES_BULK_RESTORE',
        'categories',
        categoryIds.join(','),
        { ids: categoryIds }
      );
    }

    return NextResponse.json({ success: true, message: 'Thao tác thành công' });
  } catch (error) {
    console.error('Bulk category error:', error);
    return NextResponse.json(
      { success: false, message: 'Có lỗi xảy ra khi cập nhật hàng loạt danh mục' },
      { status: 500 }
    );
  }
}
