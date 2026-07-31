import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { adminUsers, roles } from '@/lib/db/schema';
import { eq, sql, isNull } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { getRedisConnection } from '@/lib/redis/redis';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:staff');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem nhân viên');

    // SECURITY: Only Super Admins can view the full administrator list
    if (admin.role !== 'super_admin') {
      return ResponseWrapper.forbidden('Only Super Admins can access administrative user data');
    }

    const admins = await db
      .select({
        id: adminUsers.id,
        username: adminUsers.username,
        email: adminUsers.email,
        emailEncrypted: adminUsers.emailEncrypted,
        isEncrypted: adminUsers.isEncrypted,
        fullName: adminUsers.fullName,
        isActive: adminUsers.isActive,
        roleId: adminUsers.roleId,
        roleName: roles.name,
        twoFactorEnabled: adminUsers.twoFactorEnabled,
      })
      .from(adminUsers)
      .leftJoin(roles, eq(adminUsers.roleId, roles.id))
      .where(isNull(adminUsers.deletedAt));

    const { decrypt } = await import('@/lib/security/encryption');
    const resolvedAdmins = admins.map((a) => ({
      ...a,
      email: a.isEncrypted && a.emailEncrypted ? decrypt(a.emailEncrypted) : a.email,
      emailEncrypted: undefined,
      isEncrypted: undefined,
    }));

    return ResponseWrapper.success(resolvedAdmins);
  } catch (error) {
    console.error('Error fetching admins:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requirePermission('write:staff');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền cập nhật nhân viên');

    // SECURITY: Only Super Admins can manage other admins
    if (admin.role !== 'super_admin') {
      return ResponseWrapper.forbidden('Only Super Admins can manage administrative users');
    }

    const body = await request.json();
    const { id, role_id, is_active, two_factor_enabled } = body;

    if (!id) return ResponseWrapper.error('Admin ID required', 400);

    // SECURITY: Prevent deactivating self to avoid lockout
    if (id === admin.userId && is_active === false) {
      return ResponseWrapper.error('You cannot deactivate your own administrative account', 400);
    }

    const updates: any = {};
    if (role_id !== undefined) updates.roleId = role_id;
    if (is_active !== undefined) updates.isActive = is_active ? 1 : 0;
    if (two_factor_enabled !== undefined) updates.twoFactorEnabled = two_factor_enabled ? 1 : 0;

    // Always increment tokenVersion on role/status change to invalidate existing sessions
    updates.tokenVersion = sql`${adminUsers.tokenVersion} + 1`;

    if (Object.keys(updates).length <= 1 && !role_id && is_active === undefined) {
      return ResponseWrapper.error('No relevant fields to update', 400);
    }

    // Lấy dữ liệu cũ trước khi update để ghi log Before/After
    const [oldData] = await db
      .select({
        roleId: adminUsers.roleId,
        isActive: adminUsers.isActive,
        twoFactorEnabled: adminUsers.twoFactorEnabled,
      })
      .from(adminUsers)
      .where(eq(adminUsers.id, id))
      .limit(1);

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
      { role_id, is_active, two_factor_enabled },
      request
    );

    return ResponseWrapper.success(null, 'Admin updated successfully');
  } catch (error) {
    console.error('Error updating admin:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requirePermission('write:staff');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền tạo nhân viên');

    // SECURITY: Only Super Admins can create new admins
    if (admin.role !== 'super_admin') {
      return ResponseWrapper.forbidden('Only Super Admins can create administrative users');
    }

    const body = await request.json();
    const { username, email, fullName, password, roleId } = body;

    // VALIDATION
    if (!username || !email || !fullName || !password || !roleId) {
      return ResponseWrapper.error('All fields are required', 400);
    }

    // Check existing
    const { hashEmail, encrypt } = await import('@/lib/security/encryption');
    const hashedEmail = hashEmail(email);

    const existing = await db
      .select({ id: adminUsers.id })
      .from(adminUsers)
      .where(sql`${adminUsers.username} = ${username} OR ${adminUsers.emailHash} = ${hashedEmail}`)
      .limit(1);

    if (existing.length > 0) {
      return ResponseWrapper.error('Username or Email already exists', 400);
    }

    // Hash Password
    const bcrypt = await import('bcrypt');
    const passwordHash = await bcrypt.hash(password, 10);

    // Insert
    const [result] = await db.insert(adminUsers).values({
      username,
      email: '***',
      emailHash: hashedEmail,
      emailEncrypted: encrypt(email),
      isEncrypted: 1,
      fullName,
      password: passwordHash,
      roleId: parseInt(roleId),
      isActive: 1,
    });

    await logAdminAction(
      admin.userId,
      'CREATE_STAFF',
      'admin_users',
      result.insertId,
      null,
      { username, email, fullName, roleId },
      request
    );

    return ResponseWrapper.success(null, 'Admin user created successfully', 201);
  } catch (error) {
    console.error('Error creating admin:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
