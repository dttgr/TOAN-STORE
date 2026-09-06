import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { roles, rolePermissions, permissions } from '@/lib/db/schema';
import { eq, asc, inArray, sql } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

/**
 * GET - Lấy danh sách các vai trò (Roles) kèm theo quyền hạn của chúng.
 * POST - Tạo một vai trò mới và gán các quyền tương ứng.
 */
export async function GET() {
  try {
    const admin = await requirePermission('read:roles');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem vai trò');

    // Lấy danh sách Roles kèm theo danh sách ID quyền của từng role
    const allRoles = await db
      .select({
        id: roles.id,
        name: roles.name,
        description: roles.description,
        createdAt: roles.createdAt,
      })
      .from(roles)
      .orderBy(asc(roles.name));

    // Lấy thông tin chi tiết quyền cho tất cả các role trong 1 câu query duy nhất (Giải quyết N+1 query)
    const allAssignedPermissions = await db
      .select({
        roleId: rolePermissions.roleId,
        id: permissions.id,
        name: permissions.name,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id));

    const permissionsMap = new Map<number, { id: number; name: string }[]>();
    for (const p of allAssignedPermissions) {
      if (!permissionsMap.has(p.roleId)) {
        permissionsMap.set(p.roleId, []);
      }
      permissionsMap.get(p.roleId)!.push({ id: p.id, name: p.name });
    }

    const rolesWithPermissions = allRoles.map((role) => ({
      ...role,
      permissions: permissionsMap.get(role.id) || [],
    }));

    return ResponseWrapper.success(rolesWithPermissions);
  } catch (error) {
    console.error('Fetch Roles Error:', error);
    return ResponseWrapper.serverError('Internal Server Error');
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:roles');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền tạo vai trò mới');
    }

    const body = await request.json();
    const { name, description, permissionIds } = body;

    if (!name) return ResponseWrapper.error('Tên vai trò là bắt buộc', 400);

    // Sử dụng Transaction để đảm bảo tính toàn vẹn (Tạo Role + Gán Permission)
    const result = await db.transaction(async (tx) => {
      // 1. Tạo Role
      const [newRole] = await tx.insert(roles).values({
        name,
        description,
      });

      const roleId = newRole.insertId;

      // 2. Gán các quyền nếu có
      if (Array.isArray(permissionIds) && permissionIds.length > 0) {
        const links = permissionIds.map((pId) => ({
          roleId,
          permissionId: pId,
        }));
        await tx.insert(rolePermissions).values(links);
      }

      return roleId;
    });

    await logAdminAction(
      admin.userId,
      'CREATE_ROLE',
      'roles',
      result,
      null,
      { name, description, permissionIds },
      request
    );

    return ResponseWrapper.success({ id: result }, 'Đã tạo vai trò thành công');
  } catch (error: any) {
    if (error.code === 'ER_DUP_ENTRY') {
      return ResponseWrapper.error('Tên vai trò này đã tồn tại', 400);
    }
    console.error('Create Role Error:', error);
    return ResponseWrapper.serverError('Internal Server Error');
  }
}
