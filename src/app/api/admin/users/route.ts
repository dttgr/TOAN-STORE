import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { encrypt, decrypt } from '@/lib/security/encryption';
import { db } from '@/lib/db/drizzle';
import { users as usersSchema } from '@/lib/db/schema';
import { eq, and, or, like, sql, desc, count } from 'drizzle-orm';
import { ResponseWrapper } from '@/lib/api/api-response';
import { logger } from '@/lib/utils/logger';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { stripHtmlTags } from '@/lib/security/sanitize';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

// GET - Lấy danh sách users (Admin)
/**
 * API Lấy danh sách toàn bộ người dùng (Dành cho Admin).
 * Chức năng:
 * 1. Phân trang và tìm kiếm theo Tên, Email, Số điện thoại.
 * 2. Giải mã (Decrypt) số điện thoại người dùng để Admin liên hệ hỗ trợ.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:users');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xem danh sách người dùng');

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100); // M2: Cap limit
    const search = searchParams.get('search');
    const offset = (page - 1) * limit;

    const filters = [sql`${usersSchema.deletedAt} IS NULL`];

    if (search) {
      const searchConditions = [
        like(usersSchema.firstName, `%${search}%`),
        like(usersSchema.lastName, `%${search}%`),
      ];

      if (search.includes('@')) {
        const { hashEmail } = await import('@/lib/security/encryption');
        searchConditions.push(eq(usersSchema.emailHash, hashEmail(search)));
      }

      filters.push(or(...searchConditions)!);
    }

    const data = await db
      .select({
        id: usersSchema.id,
        email: usersSchema.email,
        emailEncrypted: usersSchema.emailEncrypted,
        isEncrypted: usersSchema.isEncrypted,
        firstName: usersSchema.firstName,
        lastName: usersSchema.lastName,
        phone: usersSchema.phone,
        phoneEncrypted: usersSchema.phoneEncrypted,
        isActive: usersSchema.isActive,
        isVerified: usersSchema.isVerified,
        isBanned: usersSchema.isBanned,
        membershipTier: usersSchema.membershipTier,
        avatarUrl: usersSchema.avatarUrl,
        createdAt: usersSchema.createdAt,
        updatedAt: usersSchema.updatedAt,
      })
      .from(usersSchema)
      .where(and(...filters))
      .orderBy(desc(usersSchema.createdAt))
      .limit(limit)
      .offset(offset);

    // Decrypt PII data
    const decryptedUsers = data.map((user) => ({
      ...user,
      email: user.isEncrypted && user.emailEncrypted ? decrypt(user.emailEncrypted) : user.email,
      phone:
        user.isEncrypted && user.phoneEncrypted
          ? decrypt(user.phoneEncrypted)
          : user.phone !== '***'
            ? user.phone
            : null,
      emailEncrypted: undefined,
      phoneEncrypted: undefined,
      isEncrypted: undefined,
    }));

    // Get total count
    const [countResult] = await db
      .select({ total: count() })
      .from(usersSchema)
      .where(and(...filters));

    const total = countResult?.total || 0;

    return ResponseWrapper.success(decryptedUsers, undefined, 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    logger.error(error, 'Error fetching users:');
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

const updateAdminUserSchema = z.object({
  id: z.number({ message: 'User ID is required' }),
  firstName: z.string().max(100).optional(),
  first_name: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  last_name: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  isActive: z.union([z.number().int().min(0).max(1), z.boolean()]).optional(),
  is_active: z.union([z.number().int().min(0).max(1), z.boolean()]).optional(),
  isVerified: z.union([z.number().int().min(0).max(1), z.boolean()]).optional(),
  is_verified: z.union([z.number().int().min(0).max(1), z.boolean()]).optional(),
  isBanned: z.union([z.number().int().min(0).max(1), z.boolean()]).optional(),
  is_banned: z.union([z.number().int().min(0).max(1), z.boolean()]).optional(),
  membershipTier: z.enum(['bronze', 'silver', 'gold', 'platinum']).optional(),
  membership_tier: z.enum(['bronze', 'silver', 'gold', 'platinum']).optional(),
  reason: z.string().max(500).optional(),
});

// PUT - Cập nhật user (Admin)
/**
 * API Cập nhật thông tin người dùng từ phía quản trị.
 * Chỉ cho phép cập nhật các trường an toàn như firstName, lastName, phone, isActive, membershipTier.
 */
export async function PUT(request: NextRequest) {
  try {
    const admin = await requirePermission('write:users');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền cập nhật người dùng');

    const rawBody = await request.json();
    const parsed = updateAdminUserSchema.safeParse(rawBody);
    if (!parsed.success) {
      const errors = parsed.error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
      return ResponseWrapper.error(`Dữ liệu không hợp lệ: ${errors}`, 400);
    }

    const body = parsed.data;
    const id = body.id;

    // Filter updates using strict schema mapping
    const filteredUpdates: any = {};
    let shouldRevokeTokens = false;

    const mapping: any = {
      first_name: 'firstName',
      last_name: 'lastName',
      is_active: 'isActive',
      is_verified: 'isVerified',
      is_banned: 'isBanned',
      membership_tier: 'membershipTier',
    };

    // Only map valid schema fields
    Object.keys(body).forEach((key) => {
      if (key === 'id' || key === 'reason') return;
      const targetKey = mapping[key] || key;

      if (targetKey === 'firstName' || targetKey === 'lastName') {
        const val = body[key as keyof typeof body];
        if (typeof val === 'string') {
          filteredUpdates[targetKey] = stripHtmlTags(val);
        }
      } else if (targetKey === 'phone') {
        const val = body[key as keyof typeof body];
        if (typeof val === 'string') {
          filteredUpdates.phone = '***';
          filteredUpdates.phoneEncrypted = encrypt(val);
          filteredUpdates.isEncrypted = 1;
        }
      } else if (['isActive', 'isVerified', 'isBanned'].includes(targetKey)) {
        const val = body[key as keyof typeof body];
        filteredUpdates[targetKey] = val === true || val === 1 ? 1 : 0;
      } else if (targetKey === 'membershipTier') {
        filteredUpdates[targetKey] = body[key as keyof typeof body];
      }

      if (targetKey === 'isActive' || targetKey === 'isBanned') {
        shouldRevokeTokens = true;
      }
    });

    if (Object.keys(filteredUpdates).length === 0) {
      return ResponseWrapper.error('No valid fields to update', 400);
    }

    if (shouldRevokeTokens) {
      filteredUpdates.tokenVersion = sql`${usersSchema.tokenVersion} + 1`;
    }

    // [SECURITY & FAIRNESS] Check membership tier update
    const isTierUpdating = filteredUpdates.membershipTier !== undefined;
    if (isTierUpdating) {
      const isSuperOrManager =
        admin.roleId === 1 ||
        admin.roleId === 2 ||
        (admin.role &&
          (admin.role.toLowerCase().includes('super') ||
            admin.role.toLowerCase().includes('manager') ||
            admin.role.toLowerCase().includes('quản lý'))) ||
        admin.role === 'admin' ||
        admin.role === 'manager' ||
        admin.role === 'super_admin';

      if (!isSuperOrManager) {
        return ResponseWrapper.forbidden(
          'Chỉ Quản trị viên cấp cao mới có quyền thay đổi hạng thành viên thủ công.'
        );
      }

      // 2. Require a reason/note
      if (!body.reason || body.reason.trim().length < 5) {
        return ResponseWrapper.error(
          'Bạn phải cung cấp lý do (ít nhất 5 ký tự) khi thay đổi hạng thành viên.',
          400
        );
      }
    }

    // [AUDIT FIX] Lay du lieu cu truoc khi update
    const [oldUser] = await db.select().from(usersSchema).where(eq(usersSchema.id, id)).limit(1);

    if (!oldUser) return ResponseWrapper.notFound('User not found');

    await db
      .update(usersSchema)
      .set({
        ...filteredUpdates,
        updatedAt: sql`CURRENT_TIMESTAMP`,
      })
      .where(eq(usersSchema.id, id));

    // Append reason to newValues for the log if provided
    const logNewValues = { ...filteredUpdates };
    if (body.reason) {
      logNewValues.audit_reason = body.reason;
    }

    await logAdminAction(
      admin.userId,
      'UPDATE_USER',
      'users',
      id,
      oldUser, // Full old object
      logNewValues, // New changes + reason
      request
    );

    return ResponseWrapper.success(null, 'User updated successfully');
  } catch (error) {
    logger.error(error, 'Error updating user:');
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

// DELETE - Xóa người dùng (Soft Delete)
/**
 * API Xóa người dùng (Soft Delete).
 * Thực hiện: Đánh dấu `deletedAt` và vô hiệu hóa (`isActive = 0`) thay vì xóa cứng dữ liệu.
 */
export async function DELETE(request: NextRequest) {
  try {
    const admin = await requirePermission('delete:users');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền xóa người dùng');

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return ResponseWrapper.error('User ID required', 400);

    await db
      .update(usersSchema)
      .set({
        deletedAt: sql`CURRENT_TIMESTAMP`,
        isActive: 0,
        tokenVersion: sql`${usersSchema.tokenVersion} + 1`,
      })
      .where(eq(usersSchema.id, Number(id)));

    await logAdminAction(
      admin.userId,
      'SOFT_DELETE_USER',
      'users',
      id,
      null,
      { deleted: true },
      request
    );

    return ResponseWrapper.success(null, 'Người dùng đã được xóa tạm thời (Soft Deleted)');
  } catch (error) {
    logger.error(error, 'Error deleting user:');
    return ResponseWrapper.serverError('Internal server error', error);
  }
}
