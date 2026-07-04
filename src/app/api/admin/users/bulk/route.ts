import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { users as usersSchema } from '@/lib/db/schema';
import { inArray, eq, sql } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';
import { getRedisConnection } from '@/lib/redis/redis';

export async function POST(request: NextRequest) {
  try {
    // [S3 FIX] Yêu cầu quyền write:users cho hành động hàng loạt
    const admin = await requirePermission('write:users');
    if (!admin) return ResponseWrapper.forbidden('Bạn không có quyền thực hiện hành động này');

    const body = await request.json();
    const { ids, action, value } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return ResponseWrapper.badRequest('No IDs provided');
    }

    if (action === 'delete') {
      await db
        .update(usersSchema)
        .set({
          deletedAt: new Date(),
          isActive: 0,
          tokenVersion: sql`${usersSchema.tokenVersion} + 1`,
        })
        .where(inArray(usersSchema.id, ids));
    } else if (action === 'ban') {
      await db
        .update(usersSchema)
        .set({
          isBanned: value ? 1 : 0,
          tokenVersion: sql`${usersSchema.tokenVersion} + 1`,
          updatedAt: new Date(),
        })
        .where(inArray(usersSchema.id, ids));
    } else if (action === 'restore') {
      await db
        .update(usersSchema)
        .set({
          deletedAt: null,
          isActive: 1,
        })
        .where(inArray(usersSchema.id, ids));
    } else {
      return ResponseWrapper.badRequest('Invalid action');
    }

    // Invalidate Redis cache for all bulk updated users
    try {
      const redis = getRedisConnection();
      const pipeline = redis.pipeline();
      for (const id of ids) {
        pipeline.del(`user_auth:${id}`);
      }
      await pipeline.exec();
    } catch (redisErr) {
      console.error('Failed to invalidate Redis cache in bulk user action:', redisErr);
    }

    // Log action
    await logAdminAction(
      admin.userId,
      `BULK_${action.toUpperCase()}_USERS`,
      'users',
      'multiple',
      null,
      { ids, action, value },
      request
    );

    return ResponseWrapper.success(null, 'Bulk action completed');
  } catch (error) {
    console.error('Bulk action error:', error);
    return ResponseWrapper.serverError('Error performing bulk action');
  }
}
