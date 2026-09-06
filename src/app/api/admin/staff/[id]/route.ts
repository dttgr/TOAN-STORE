import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { adminUsers } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { getRedisConnection } from '@/lib/redis/redis';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:staff');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền cập nhật nhân viên');

    const { id: paramId } = await params;
    const id = parseInt(paramId);
    if (isNaN(id)) return ResponseWrapper.badRequest('Invalid staff ID');

    const body = await request.json();
    const { roleId, role_id, isActive, is_active, twoFactorEnabled, two_factor_enabled } = body;

    const finalRoleId = roleId !== undefined ? roleId : role_id;
    const finalIsActive = isActive !== undefined ? isActive : is_active;
    const final2FA = twoFactorEnabled !== undefined ? twoFactorEnabled : two_factor_enabled;

    if (id === admin.userId && finalIsActive === 0) {
      return ResponseWrapper.error('You cannot deactivate your own administrative account', 400);
    }

    const updates: any = {};
    if (finalRoleId !== undefined) updates.roleId = finalRoleId;
    if (finalIsActive !== undefined) updates.isActive = finalIsActive ? 1 : 0;
    if (final2FA !== undefined) updates.twoFactorEnabled = final2FA ? 1 : 0;

    updates.tokenVersion = sql`${adminUsers.tokenVersion} + 1`;

    if (Object.keys(updates).length <= 1) {
      return ResponseWrapper.error('No relevant fields to update', 400);
    }

    const [oldData] = await db
      .select({
        roleId: adminUsers.roleId,
        isActive: adminUsers.isActive,
        twoFactorEnabled: adminUsers.twoFactorEnabled,
      })
      .from(adminUsers)
      .where(eq(adminUsers.id, id))
      .limit(1);

    if (!oldData) {
      return ResponseWrapper.notFound('Staff user not found');
    }

    // HIERARCHY SECURITY: Non-Super Admins CANNOT modify Super Admin accounts (roleId === 1)
    const isOperatorSuperAdmin =
      admin.roleId === 1 ||
      admin.role === 'super_admin' ||
      (admin.role && admin.role.toLowerCase().includes('super'));

    if (oldData.roleId === 1 && !isOperatorSuperAdmin) {
      return ResponseWrapper.forbidden(
        'Chỉ Quản trị viên Tối cao (Super Admin) mới có quyền chỉnh sửa hoặc khóa tài khoản Super Admin khác.'
      );
    }

    await db.update(adminUsers).set(updates).where(eq(adminUsers.id, id));

    try {
      const redis = getRedisConnection();
      await redis.del(`admin_auth:${id}`);
    } catch (redisErr) {
      console.error('Failed to invalidate Redis cache for updated admin:', redisErr);
    }

    await logAdminAction(
      admin.userId,
      'UPDATE_STAFF',
      'admin_users',
      id,
      oldData,
      updates,
      request
    );

    return ResponseWrapper.success(null, 'Nhân viên đã được cập nhật thành công');
  } catch (error) {
    console.error('Error in staff [id] PATCH endpoint:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requirePermission('delete:staff');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xóa nhân viên');

    if (admin.role !== 'super_admin') {
      return ResponseWrapper.forbidden('Only Super Admins can delete administrative users');
    }

    const { id: paramId } = await params;
    const id = parseInt(paramId);
    if (isNaN(id)) return ResponseWrapper.badRequest('Invalid staff ID');

    if (id === admin.userId) {
      return ResponseWrapper.error('You cannot delete your own administrative account', 400);
    }

    const [oldData] = await db
      .select({
        username: adminUsers.username,
        email: adminUsers.email,
        fullName: adminUsers.fullName,
      })
      .from(adminUsers)
      .where(eq(adminUsers.id, id))
      .limit(1);

    if (!oldData) {
      return ResponseWrapper.notFound('Staff user not found');
    }

    // Soft delete by setting deletedAt
    await db
      .update(adminUsers)
      .set({
        deletedAt: new Date(),
        isActive: 0,
        tokenVersion: sql`${adminUsers.tokenVersion} + 1`,
      })
      .where(eq(adminUsers.id, id));

    try {
      const redis = getRedisConnection();
      await redis.del(`admin_auth:${id}`);
    } catch (redisErr) {
      console.error('Failed to invalidate Redis cache for deleted admin:', redisErr);
    }

    await logAdminAction(admin.userId, 'DELETE_STAFF', 'admin_users', id, oldData, null, request);

    return ResponseWrapper.success(null, 'Nhân viên đã được xóa thành công');
  } catch (error) {
    console.error('Error in staff [id] DELETE endpoint:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:staff');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền cập nhật nhân viên');

    const { id: paramId } = await params;
    const id = parseInt(paramId);
    if (isNaN(id)) return ResponseWrapper.badRequest('Invalid staff ID');

    const body = await request.json();
    const { username, email, fullName, password, roleId } = body;

    const { hashEmail, encrypt, decrypt } = await import('@/lib/security/encryption');

    const updates: any = {};
    if (username !== undefined) updates.username = username;
    if (email !== undefined) {
      updates.email = '***';
      updates.emailHash = hashEmail(email);
      updates.emailEncrypted = encrypt(email);
      updates.isEncrypted = 1;
    }
    if (fullName !== undefined) updates.fullName = fullName;
    if (roleId !== undefined) updates.roleId = parseInt(roleId);

    if (password) {
      const bcrypt = await import('bcrypt');
      updates.password = await bcrypt.hash(password, 10);
    }

    updates.tokenVersion = sql`${adminUsers.tokenVersion} + 1`;

    const [oldData] = await db
      .select({
        username: adminUsers.username,
        email: adminUsers.email,
        emailEncrypted: adminUsers.emailEncrypted,
        isEncrypted: adminUsers.isEncrypted,
        fullName: adminUsers.fullName,
        roleId: adminUsers.roleId,
      })
      .from(adminUsers)
      .where(eq(adminUsers.id, id))
      .limit(1);

    if (!oldData) {
      return ResponseWrapper.notFound('Staff user not found');
    }

    // Decrypt old email for clean logging
    const resolvedOldEmail =
      oldData.isEncrypted && oldData.emailEncrypted
        ? decrypt(oldData.emailEncrypted)
        : oldData.email;

    const logOldData = {
      username: oldData.username,
      email: resolvedOldEmail,
      fullName: oldData.fullName,
      roleId: oldData.roleId,
    };

    await db.update(adminUsers).set(updates).where(eq(adminUsers.id, id));

    try {
      const redis = getRedisConnection();
      await redis.del(`admin_auth:${id}`);
    } catch (redisErr) {
      console.error('Failed to invalidate Redis cache for updated admin:', redisErr);
    }

    await logAdminAction(
      admin.userId,
      'UPDATE_STAFF_DETAILS',
      'admin_users',
      id,
      logOldData,
      updates,
      request
    );

    return ResponseWrapper.success(null, 'Thông tin nhân viên đã được cập nhật thành công');
  } catch (error) {
    console.error('Error in staff [id] PUT endpoint:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
