import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { users as usersTable } from '@/lib/db/schema';
import { eq, sql } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { encrypt, decrypt } from '@/lib/security/encryption';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { getRedisConnection } from '@/lib/redis/redis';
import { z } from 'zod';

const patchUserSchema = z.object({
  is_active: z.union([z.number().int().min(0).max(1), z.boolean()]).optional(),
  first_name: z.string().max(100).optional(),
  last_name: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  is_banned: z.union([z.number().int().min(0).max(1), z.boolean()]).optional(),
  membership_tier: z.enum(['bronze', 'silver', 'gold', 'platinum']).optional(),
});

/**
 * PATCH /api/admin/users/[id] - Update user (admin role, status, etc.)
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requirePermission('write:users');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền chỉnh sửa thông tin khách hàng');
    }

    const { id } = await params;
    const userId = parseInt(id);
    if (isNaN(userId)) {
      return ResponseWrapper.error('Invalid user ID', 400);
    }

    const rawBody = await request.json();
    const parsed = patchUserSchema.safeParse(rawBody);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
      return ResponseWrapper.error(`Dữ liệu không hợp lệ: ${errors}`, 400);
    }

    const body = parsed.data;
    const updateData: any = {};
    let shouldRevokeTokens = false;

    if (body.is_active !== undefined) {
      updateData.isActive = body.is_active === true || body.is_active === 1 ? 1 : 0;
      shouldRevokeTokens = true;
    }

    if (body.first_name !== undefined) {
      updateData.firstName = body.first_name;
    }

    if (body.last_name !== undefined) {
      updateData.lastName = body.last_name;
    }

    if (body.phone !== undefined) {
      updateData.phone = '***';
      updateData.phoneEncrypted = encrypt(body.phone);
      updateData.isEncrypted = 1;
    }

    if (body.is_banned !== undefined) {
      updateData.isBanned = body.is_banned === true || body.is_banned === 1 ? 1 : 0;
      shouldRevokeTokens = true;
    }

    if (body.membership_tier !== undefined) {
      updateData.membershipTier = body.membership_tier;
    }

    if (Object.keys(updateData).length === 0) {
      return ResponseWrapper.error('No fields to update', 400);
    }

    if (shouldRevokeTokens) {
      updateData.tokenVersion = sql`${usersTable.tokenVersion} + 1`;
    }

    updateData.updatedAt = new Date();

    await db.update(usersTable).set(updateData).where(eq(usersTable.id, userId));

    if (shouldRevokeTokens) {
      try {
        const redis = getRedisConnection();
        await redis.del(`user_auth:${userId}`);
      } catch (redisErr) {
        console.error('Failed to invalidate Redis cache for updated user:', redisErr);
      }
    }

    await logAdminAction(admin.userId, 'PATCH_USER', 'users', userId, null, body, request);

    const [user] = await db
      .select({
        id: usersTable.id,
        email: usersTable.email,
        emailEncrypted: usersTable.emailEncrypted,
        firstName: usersTable.firstName,
        lastName: usersTable.lastName,
        phone: usersTable.phone,
        phoneEncrypted: usersTable.phoneEncrypted,
        isEncrypted: usersTable.isEncrypted,
        isActive: usersTable.isActive,
        isBanned: usersTable.isBanned,
        createdAt: usersTable.createdAt,
      })
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);

    if (!user) {
      return ResponseWrapper.notFound('User not found');
    }

    if (user.isEncrypted) {
      if (user.phoneEncrypted) {
        user.phone = decrypt(user.phoneEncrypted);
      }
      if (user.emailEncrypted) {
        user.email = decrypt(user.emailEncrypted);
      }
    }

    // Clean sensitive encrypted fields from response
    const { emailEncrypted: _, phoneEncrypted: __, isEncrypted: ___, ...cleanUser } = user as any;

    return ResponseWrapper.success(cleanUser, 'User updated successfully');
  } catch (error) {
    console.error('Error updating user:', error);
    return ResponseWrapper.serverError('Failed to update user', error);
  }
}

/**
 * DELETE /api/admin/users/[id] - Delete user (Soft Delete)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // [S2 FIX] Yêu cầu quyền delete:users thay vì chỉ checkAdminAuth
    const admin = await requirePermission('delete:users');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xóa người dùng');
    }

    const { id } = await params;
    const userId = parseInt(id);
    if (isNaN(userId)) {
      return ResponseWrapper.error('Invalid user ID', 400);
    }

    await db
      .update(usersTable)
      .set({
        deletedAt: new Date(),
        isActive: 0,
        tokenVersion: sql`${usersTable.tokenVersion} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(usersTable.id, userId));

    try {
      const redis = getRedisConnection();
      await redis.del(`user_auth:${userId}`);
    } catch (redisErr) {
      console.error('Failed to invalidate Redis cache for deleted user:', redisErr);
    }

    await logAdminAction(
      admin.userId,
      'SOFT_DELETE_USER',
      'users',
      userId,
      null,
      { deleted: true },
      request
    );

    return ResponseWrapper.success(null, 'User deleted successfully');
  } catch (error) {
    console.error('Error deleting user:', error);
    return ResponseWrapper.serverError('Failed to delete user', error);
  }
}
