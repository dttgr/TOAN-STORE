import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { roles, rolePermissions } from '@/lib/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';

/**
 * PATCH - Cập nhật thông tin vai trò và danh sách quyền hạn.
 * DELETE - Xóa một vai trò khỏi hệ thống.
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:roles');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền chỉnh sửa vai trò');
    }

    const { id: idStr } = await params;
    const id = parseInt(idStr);
    const body = await request.json();
    const { name, description, permissionIds } = body;

    // Fetch old data for audit logging
    const [oldRole] = await db.select().from(roles).where(eq(roles.id, id)).limit(1);

    // HIERARCHY SECURITY: Non-Super Admins CANNOT modify Super Admin role permissions (roleId === 1 or name === 'super_admin')
    const isOperatorSuperAdmin =
      admin.roleId === 1 ||
      admin.role === 'super_admin' ||
      (admin.role && admin.role.toLowerCase().includes('super'));

    if ((id === 1 || oldRole?.name === 'super_admin') && !isOperatorSuperAdmin) {
      return ResponseWrapper.forbidden(
        'Chỉ Quản trị viên Tối cao (Super Admin) mới có quyền thay đổi thông tin hoặc phân quyền của vai trò Super Admin.'
      );
    }

    const oldPerms = await db
      .select({ id: rolePermissions.permissionId })
      .from(rolePermissions)
      .where(eq(rolePermissions.roleId, id));
    const oldData = { ...oldRole, permissionIds: oldPerms.map((p) => p.id) };

    await db.transaction(async (tx) => {
      // 1. Cập nhật thông tin cơ bản
      if (name || description) {
        await tx
          .update(roles)
          .set({
            ...(name && { name }),
            ...(description !== undefined && { description }),
          })
          .where(eq(roles.id, id));
      }

      // 2. Cập nhật quyền hạn (Xóa cũ, Thêm mới)
      if (Array.isArray(permissionIds)) {
        await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, id));

        if (permissionIds.length > 0) {
          const links = permissionIds.map((pId: number) => ({
            roleId: id,
            permissionId: pId,
          }));
          await tx.insert(rolePermissions).values(links);
        }
      }
    });

    await logAdminAction(
      admin.userId,
      'UPDATE_ROLE',
      'roles',
      id,
      oldData,
      { name, description, permissionIds },
      request
    );

    return ResponseWrapper.success(null, 'Đã cập nhật vai trò thành công');
  } catch (error) {
    console.error('Update Role Error:', error);
    return ResponseWrapper.serverError('Internal Server Error');
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission('delete:roles');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xóa vai trò');
    }

    const { id: idStr } = await params;
    const id = parseInt(idStr);

    // Không được xóa role super_admin mặc định (ID thường là 1, hoặc check name)
    const [role] = await db.select().from(roles).where(eq(roles.id, id)).limit(1);
    if (role && role.name === 'super_admin') {
      return ResponseWrapper.error('Không thể xóa vai trò quản trị tối cao', 400);
    }

    await db.transaction(async (tx) => {
      // Xóa các liên kết quyền trước
      await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, id));
      // Xóa role
      await tx.delete(roles).where(eq(roles.id, id));
    });

    await logAdminAction(
      admin.userId,
      'DELETE_ROLE',
      'roles',
      id,
      { name: role?.name },
      null,
      request
    );

    return ResponseWrapper.success(null, 'Đã xóa vai trò thành công');
  } catch (error) {
    console.error('Delete Role Error:', error);
    return ResponseWrapper.serverError('Internal Server Error');
  }
}
