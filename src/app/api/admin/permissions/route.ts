import { db } from '@/lib/db/drizzle';
import { permissions } from '@/lib/db/schema';
import { ResponseWrapper } from '@/lib/api/api-response';
import { checkAdminAuth } from '@/lib/auth/auth';
import { asc } from 'drizzle-orm';

/**
 * API Lấy danh sách toàn bộ các quyền hạn (Permissions) có trong hệ thống.
 * Chỉ dành cho quản trị viên.
 */
export async function GET() {
  try {
    const admin = await checkAdminAuth();
    if (!admin) return ResponseWrapper.unauthorized();

    const allPermissions = await db.select().from(permissions).orderBy(asc(permissions.name));

    return ResponseWrapper.success(allPermissions);
  } catch (error) {
    console.error('Fetch Permissions Error:', error);
    return ResponseWrapper.serverError('Internal Server Error');
  }
}
