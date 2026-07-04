import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/drizzle';
import { notifications as notificationsTable } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';

/**
 * GET: Fetch notifications for the current user
 */
async function getHandler(req: NextRequest) {
  try {
    const user = await verifyAuth();
    if (!user) {
      return ResponseWrapper.unauthorized();
    }

    const notificationData = await db
      .select()
      .from(notificationsTable)
      .where(eq(notificationsTable.userId, user.userId))
      .orderBy(desc(notificationsTable.createdAt))
      .limit(50);

    const mappedNotifications = notificationData.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      is_read: !!n.isRead,
      link: n.linkUrl,
      created_at: n.createdAt,
    }));

    return ResponseWrapper.success(mappedNotifications);
  } catch (error) {
    console.error('Fetch notifications error:', error);
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

/**
 * PATCH: Mark notification(s) as read
 */
async function patchHandler(req: NextRequest) {
  try {
    const user = await verifyAuth();
    if (!user) {
      return ResponseWrapper.unauthorized();
    }

    const { notificationId, all } = await req.json();

    if (all) {
      await db
        .update(notificationsTable)
        .set({ isRead: 1 })
        .where(eq(notificationsTable.userId, user.userId));
    } else if (notificationId) {
      await db
        .update(notificationsTable)
        .set({ isRead: 1 })
        .where(
          and(
            eq(notificationsTable.id, Number(notificationId)),
            eq(notificationsTable.userId, user.userId)
          )
        );
    }

    return ResponseWrapper.success();
  } catch (error) {
    console.error('Update notification error:', error);
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

/**
 * DELETE: Remove notification(s)
 */
async function deleteHandler(req: NextRequest) {
  try {
    const user = await verifyAuth();
    if (!user) {
      return ResponseWrapper.unauthorized();
    }

    const { notificationId, all } = await req.json();

    if (all) {
      await db.delete(notificationsTable).where(eq(notificationsTable.userId, user.userId));
    } else if (notificationId) {
      await db
        .delete(notificationsTable)
        .where(
          and(
            eq(notificationsTable.id, Number(notificationId)),
            eq(notificationsTable.userId, user.userId)
          )
        );
    }

    return ResponseWrapper.success();
  } catch (error) {
    console.error('Delete notification error:', error);
    return ResponseWrapper.serverError('Internal server error', error);
  }
}

export const GET = withRateLimit(getHandler, {
  tag: 'public_notifications_get',
  limit: 100,
  windowMs: 15 * 60 * 1000,
});

export const PATCH = withRateLimit(patchHandler, {
  tag: 'public_notifications_patch',
  limit: 30,
  windowMs: 15 * 60 * 1000,
});

export const DELETE = withRateLimit(deleteHandler, {
  tag: 'public_notifications_delete',
  limit: 30,
  windowMs: 15 * 60 * 1000,
});
