import { db } from '@/lib/db/drizzle';
import { permissions } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { asc } from 'drizzle-orm';

/**
 * API Lấy danh sách toàn bộ các quyền hạn (Permissions) có trong hệ thống.
 * Chỉ dành cho quản trị viên.
 */
export async function GET() {
  try {
    const admin = await requirePermission('read:roles');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem danh sách quyền');

    const allPermissions = await db.select().from(permissions).orderBy(asc(permissions.name));

    return ResponseWrapper.success(allPermissions);
  } catch (error) {
    console.error('Fetch Permissions Error:', error);
    return ResponseWrapper.serverError('Internal Server Error');
  }
}
