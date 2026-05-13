import { NextRequest } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { users as usersSchema } from '@/lib/db/schema';
import { inArray, eq, sql } from 'drizzle-orm';
import { checkAdminAuth } from '@/lib/auth/auth';
import { logAdminAction } from '@/lib/db/repositories/audit';
import { ResponseWrapper } from '@/lib/api/api-response';

export async function POST(request: NextRequest) {
  try {
    const admin = await checkAdminAuth();
    if (!admin) return ResponseWrapper.unauthorized();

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
    } else {
      return ResponseWrapper.badRequest('Invalid action');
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
