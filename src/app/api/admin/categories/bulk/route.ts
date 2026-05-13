import { NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { categories as categoriesSchema } from '@/lib/db/schema';
import { eq, sql, inArray } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';

export async function POST(req: Request) {
  try {
    const admin = await checkAdminAuth();
    if (!admin) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const { ids, action, value } = await req.json();

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ success: false, message: 'No IDs provided' }, { status: 400 });
    }

    if (action === 'delete') {
      // Soft delete
      await db
        .update(categoriesSchema)
        .set({ deletedAt: new Date() })
        .where(inArray(categoriesSchema.id, ids));

      await logAdminAction(admin.userId, 'CATEGORIES_BULK_DELETE', 'categories', ids.join(','), {
        ids,
      });
    } else if (action === 'activate') {
      await db
        .update(categoriesSchema)
        .set({ isActive: 1 })
        .where(inArray(categoriesSchema.id, ids));
    } else if (action === 'deactivate') {
      await db
        .update(categoriesSchema)
        .set({ isActive: 0 })
        .where(inArray(categoriesSchema.id, ids));
    } else if (action === 'restore') {
      // Restore from trash
      await db
        .update(categoriesSchema)
        .set({ deletedAt: null })
        .where(inArray(categoriesSchema.id, ids));

      await logAdminAction(admin.userId, 'CATEGORIES_BULK_RESTORE', 'categories', ids.join(','), {
        ids,
      });
    }

    return NextResponse.json({ success: true, message: 'Thao tác thành công' });
  } catch (error: any) {
    console.error('Bulk category error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
