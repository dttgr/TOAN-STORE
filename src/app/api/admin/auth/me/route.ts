import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import {
  adminUsers,
  roles,
  rolePermissions,
  permissions as permissionsTable,
} from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';

/**
 * API Lấy thông tin admin hiện tại và danh sách quyền hạn.
 * Dùng để đồng bộ trạng thái UI (ẩn/hiện nút) ở phía Client.
 */
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await checkAdminAuth();

    if (!session) {
      return ResponseWrapper.unauthorized();
    }

    // 1. Lấy thông tin cơ bản của Admin
    const [admin] = await db
      .select({
        id: adminUsers.id,
        username: adminUsers.username,
        email: adminUsers.email,
        fullName: adminUsers.fullName,
        roleId: adminUsers.roleId,
        roleName: roles.name,
      })
      .from(adminUsers)
      .leftJoin(roles, eq(adminUsers.roleId, roles.id))
      .where(eq(adminUsers.id, session.userId))
      .limit(1);

    if (!admin) {
      return ResponseWrapper.error('Admin not found', 404);
    }

    // 2. Lấy danh sách quyền hạn (Permissions)
    let permissions: string[] = [];

    if (admin.roleName === 'super_admin') {
      // Super Admin có mọi quyền ứng với các hành động hệ thống
      permissions = ['*'];
    } else if (admin.roleId) {
      const perms = await db
        .select({ name: permissionsTable.name })
        .from(permissionsTable)
        .innerJoin(rolePermissions, eq(rolePermissions.permissionId, permissionsTable.id))
        .where(eq(rolePermissions.roleId, admin.roleId));

      permissions = perms.map((p) => p.name);
    }

    return ResponseWrapper.success({
      user: admin,
      permissions,
    });
  } catch (error) {
    console.error('Me API Error:', error);
    return ResponseWrapper.serverError('Internal Server Error', error);
  }
}
