import { NextRequest, NextResponse } from 'next/server';
import { createSupportChat, getUserActiveChat, getGuestActiveChat } from '@/lib/db/supportChat';
import { verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import {
  SUPPORT_MESSAGE_MAX_LENGTH,
  SUPPORT_NAME_MAX_LENGTH,
  cleanSupportEmail,
  cleanSupportText,
  isValidSupportEmail,
} from '@/lib/support/chat-validation';

/**
 * API Bắt đầu phiên hỗ trợ trực tuyến (Support Chat).
 * Chức năng:
 * 1. Tạo phiên chat mới hoặc khôi phục phiên chat cũ (Resume) nếu còn hoạt động.
 * 2. Hỗ trợ cả thành viên và khách vãng lai (Guest).
 * 3. Cấp Access Token cho khách để bảo mật phiên chat mà không cần login.
 */
async function startSupportChatHandler(request: NextRequest) {
  try {
    const session = await verifyAuth();
    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    const { guestEmail, guestName, initialMessage } = body;
    const userId = session?.userId ? Number(session.userId) : null;
    const cleanEmail = cleanSupportEmail(guestEmail);
    const cleanName = cleanSupportText(guestName);
    const cleanInitialMessage = cleanSupportText(initialMessage);

    // Validation
    if (!userId && (!cleanEmail || !cleanName)) {
      return ResponseWrapper.error('Login or guest information is required', 400);
    }
    if (!userId && !isValidSupportEmail(cleanEmail)) {
      return ResponseWrapper.error('Email khách không hợp lệ', 400);
    }
    if (!userId && cleanName.length > SUPPORT_NAME_MAX_LENGTH) {
      return ResponseWrapper.error(
        `Tên khách không được vượt quá ${SUPPORT_NAME_MAX_LENGTH} ký tự`,
        400
      );
    }
    if (cleanInitialMessage.length > SUPPORT_MESSAGE_MAX_LENGTH) {
      return ResponseWrapper.error(
        `Tin nhắn không được vượt quá ${SUPPORT_MESSAGE_MAX_LENGTH} ký tự`,
        400
      );
    }

    // Check if user already has an active chat
    let existingChat;
    if (userId) {
      existingChat = await getUserActiveChat(userId);
    } else if (cleanEmail) {
      existingChat = await getGuestActiveChat(cleanEmail);
    }

    if (existingChat) {
      return ResponseWrapper.success(
        {
          chatId: existingChat.id,
          status: existingChat.status,
          accessToken: userId ? undefined : existingChat.accessToken,
          isNew: false,
        },
        'Resumed existing chat session'
      );
    }

    const { chatId, accessToken } = await createSupportChat({
      userId: userId || undefined,
      guestEmail: cleanEmail,
      guestName: cleanName,
      initialMessage: cleanInitialMessage,
    });

    return ResponseWrapper.success(
      {
        chatId,
        accessToken,
        status: 'waiting',
        isNew: true,
      },
      'Chat session created'
    );
  } catch (error) {
    console.error('Start chat error:', error);
    return ResponseWrapper.serverError('Failed to start chat', error);
  }
}

export const POST = withRateLimit(startSupportChatHandler, {
  tag: 'support_chat_start',
  limit: 10,
  windowMs: 60 * 60 * 1000,
});
