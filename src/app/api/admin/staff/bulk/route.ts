import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { adminUsers } from '@/lib/db/schema';
import { inArray } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ids, action } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    const staffIds = [...new Set(ids.map(Number))].filter((id) => Number.isInteger(id) && id > 0);
    if (staffIds.length !== ids.length || staffIds.length > 500) {
      return ResponseWrapper.badRequest('Danh sách ID nhân viên không hợp lệ');
    }

    const permission = action === 'delete' ? 'delete:staff' : 'write:staff';
    const admin = await requirePermission(permission);
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thao tác nhân viên');

    if (action === 'delete') {
      await db
        .update(adminUsers)
        .set({
          deletedAt: new Date(),
          isActive: 0,
          updatedAt: new Date(),
        })
        .where(inArray(adminUsers.id, staffIds));
    } else if (action === 'restore') {
      await db
        .update(adminUsers)
        .set({
          deletedAt: null,
          isActive: 1,
          updatedAt: new Date(),
        })
        .where(inArray(adminUsers.id, staffIds));
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_${action.toUpperCase()}_STAFF`,
      'admin_users',
      'multiple',
      null,
      { ids: staffIds, action },
      request
    );

    return ResponseWrapper.success(null, 'Bulk action completed');
  } catch (error) {
    console.error('Bulk staff action error:', error);
    return ResponseWrapper.serverError('Error performing bulk action');
  }
}
