import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { db } from '@/lib/db/drizzle';
import { chatSessions, chatMessages, users } from '@/lib/db/schema';
import { eq, desc, and, sql } from 'drizzle-orm';
import { logAdminAction } from '@/lib/db/repositories/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const admin = await requirePermission('read:ai_knowledge');
    if (!admin) return ResponseWrapper.forbidden();

    const { searchParams } = new URL(request.url);
    const sessionIdParam = searchParams.get('session_id');

    // Single session with messages history
    if (sessionIdParam) {
      const [session] = await db
        .select({
          id: chatSessions.id,
          sessionId: chatSessions.sessionId,
          status: chatSessions.status,
          satisfactionScore: chatSessions.satisfactionScore,
          totalMessages: chatSessions.totalMessages,
          lastMessageAt: chatSessions.lastMessageAt,
          createdAt: chatSessions.createdAt,
          takenOverAt: chatSessions.takenOverAt,
          userName: users.fullName,
          userEmail: users.email,
          guestName: chatSessions.guestName,
        })
        .from(chatSessions)
        .leftJoin(users, eq(chatSessions.userId, users.id))
        .where(eq(chatSessions.sessionId, sessionIdParam))
        .limit(1);

      if (!session) return ResponseWrapper.notFound('Không tìm thấy phiên chat');

      const messages = await db
        .select()
        .from(chatMessages)
        .where(eq(chatMessages.sessionId, session.id))
        .orderBy(chatMessages.createdAt);

      return ResponseWrapper.success({ session, messages });
    }

    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const status = searchParams.get('status');
    const offset = (page - 1) * limit;

    const filters: any[] = [];
    if (status) filters.push(eq(chatSessions.status, status as any));

    const data = await db
      .select({
        id: chatSessions.id,
        sessionId: chatSessions.sessionId,
        status: chatSessions.status,
        satisfactionScore: chatSessions.satisfactionScore,
        totalMessages: chatSessions.totalMessages,
        lastMessageAt: chatSessions.lastMessageAt,
        createdAt: chatSessions.createdAt,
        takenOverAt: chatSessions.takenOverAt,
        userName: users.fullName,
        userEmail: users.email,
        guestName: chatSessions.guestName,
      })
      .from(chatSessions)
      .leftJoin(users, eq(chatSessions.userId, users.id))
      .where(filters.length > 0 ? and(...filters) : undefined)
      .orderBy(desc(chatSessions.lastMessageAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(chatSessions)
      .where(filters.length > 0 ? and(...filters) : undefined);

    return ResponseWrapper.success({ sessions: data }, undefined, 200, {
      page,
      limit,
      total: Number(total),
      totalPages: Math.ceil(Number(total) / limit),
    });
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi tải danh sách phiên chat', error);
  }
}

export async function PATCH(request: NextRequest) {
  // Admin takes over a chat session
  try {
    const admin = await requirePermission('write:ai_knowledge');
    if (!admin) return ResponseWrapper.forbidden();

    const body = await request.json();
    const { sessionId, action } = body; // action: 'takeover' | 'close'

    if (!sessionId || !action) return ResponseWrapper.badRequest('Thiếu sessionId hoặc action');

    const [session] = await db
      .select()
      .from(chatSessions)
      .where(eq(chatSessions.sessionId, sessionId))
      .limit(1);
    if (!session) return ResponseWrapper.notFound('Không tìm thấy phiên chat');

    const updateData: any = { updatedAt: new Date() };
    if (action === 'takeover') {
      updateData.status = 'taken_over';
      updateData.takenOverByAdminId = admin.userId;
      updateData.takenOverAt = new Date();
    } else if (action === 'close') {
      updateData.status = 'closed';
    }

    await db.update(chatSessions).set(updateData).where(eq(chatSessions.sessionId, sessionId));
    await logAdminAction(
      admin.userId,
      `CHAT_${action.toUpperCase()}`,
      'chat_sessions',
      session.id,
      null,
      { sessionId, action },
      request
    );
    return ResponseWrapper.success(
      null,
      action === 'takeover' ? 'Đã tiếp quản phiên chat' : 'Đã đóng phiên chat'
    );
  } catch (error: any) {
    return ResponseWrapper.serverError('Lỗi khi cập nhật phiên chat', error);
  }
}
