import { NextRequest } from 'next/server';
import {
  getSupportChat,
  getSupportMessages,
  createSupportMessage,
  markMessagesAsRead,
} from '@/lib/db/supportChat';
import { checkAdminAuth, verifyAuth } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import {
  SUPPORT_MESSAGE_MAX_LENGTH,
  cleanSupportText,
  isValidSupportImageUrl,
  normalizeSupportLimit,
} from '@/lib/support/chat-validation';

/**
 * API Lấy danh sách tin nhắn trong phiên chat.
 * Tính năng: Tự động đánh dấu các tin nhắn từ Admin là "Đã đọc" khi khách hàng truy xuất tin nhắn mới.
 */
async function getMessagesHandler(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const { chatId: chatIdStr } = await params;
    const chatId = parseInt(chatIdStr);
    if (!Number.isInteger(chatId) || chatId <= 0) {
      return ResponseWrapper.badRequest('Invalid chatId');
    }

    const { searchParams } = new URL(request.url);
    const since = searchParams.get('since');
    const limit = normalizeSupportLimit(searchParams.get('limit'));
    const sinceDate = since ? new Date(since) : undefined;

    if (since && (!sinceDate || Number.isNaN(sinceDate.getTime()))) {
      return ResponseWrapper.badRequest('Invalid since');
    }

    // Get chat to verify it exists
    const chat = await getSupportChat(chatId);
    if (!chat) {
      return ResponseWrapper.notFound('Chat not found');
    }

    const admin = await checkAdminAuth();

    // Ownership check for registered users. Admins may read chats from the admin console.
    if (!admin && chat.user_id) {
      const session = await verifyAuth();
      if (!session || Number(session.userId) !== chat.user_id) {
        return ResponseWrapper.forbidden('Unauthorized access to chat');
      }
    } else if (!admin) {
      // Guest check via Token
      const token = request.headers.get('x-chat-token');
      if (!token || token !== chat.access_token) {
        return ResponseWrapper.forbidden('Unauthorized access (missing or invalid token)');
      }
    }

    // Get messages
    const messages = await getSupportMessages(chatId, {
      since: sinceDate,
      limit,
    });

    await markMessagesAsRead(chatId, admin ? 'customer' : 'admin');

    return ResponseWrapper.success({
      messages,
      chatStatus: chat.status,
    });
  } catch (error) {
    console.error('Get messages error:', error);
    return ResponseWrapper.serverError('Failed to get messages', error);
  }
}

/**
 * API Gửi tin nhắn mới từ phía khách hàng lên hệ thống hỗ trợ.
 * Hỗ trợ gửi văn bản kèm theo hình ảnh minh họa (imageUrl).
 */
async function postMessageHandler(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const { chatId: chatIdStr } = await params;
    const chatId = parseInt(chatIdStr);
    if (!Number.isInteger(chatId) || chatId <= 0) {
      return ResponseWrapper.badRequest('Invalid chatId');
    }

    const session = await verifyAuth();
    let body: any;
    try {
      body = await request.json();
    } catch {
      return ResponseWrapper.badRequest('JSON body không hợp lệ');
    }

    const { message, imageUrl } = body;
    const userId = session?.userId ? Number(session.userId) : null;
    const cleanMessage = cleanSupportText(message);

    if ((!cleanMessage || !cleanMessage.trim()) && !imageUrl) {
      return ResponseWrapper.error('Message or image is required', 400);
    }
    if (cleanMessage.length > SUPPORT_MESSAGE_MAX_LENGTH) {
      return ResponseWrapper.error(
        `Tin nhắn không được vượt quá ${SUPPORT_MESSAGE_MAX_LENGTH} ký tự`,
        400
      );
    }
    if (!isValidSupportImageUrl(imageUrl)) {
      return ResponseWrapper.error('Image URL không hợp lệ', 400);
    }

    // Verify chat exists
    const chat = await getSupportChat(chatId);
    if (!chat) {
      return ResponseWrapper.notFound('Chat not found');
    }

    if (chat.status === 'resolved' || chat.status === 'closed') {
      return ResponseWrapper.error(
        'Phiên hỗ trợ này đã kết thúc. Quý khách vui lòng bắt đầu phiên hỗ trợ mới.',
        400
      );
    }

    // Ownership check
    if (chat.user_id) {
      if (!userId || userId !== chat.user_id) {
        return ResponseWrapper.forbidden('Unauthorized');
      }
    } else {
      // Guest check via Token
      const token = request.headers.get('x-chat-token');
      if (!token || token !== chat.access_token) {
        return ResponseWrapper.forbidden('Unauthorized access (missing or invalid token)');
      }
    }

    // Create message
    const messageId = await createSupportMessage({
      chatId,
      senderType: 'customer',
      senderId: userId || undefined,
      message: cleanMessage,
      imageUrl,
    });

    // Gửi thông báo đến Telegram Admin theo thời gian thực (non-blocking)
    void (async () => {
      try {
        const { notifyNewSupportMessage } = await import('@/lib/utils/telegram');
        const customerName =
          [chat.user_first_name, chat.user_last_name].filter(Boolean).join(' ') ||
          chat.guest_name ||
          'Khách hàng';
        await notifyNewSupportMessage({
          chatId,
          customerName,
          email: chat.user_email || (chat.guest_email !== '***' ? chat.guest_email : undefined),
          phone: chat.user_phone,
          message: cleanMessage,
        });
      } catch (err) {
        console.error('[SupportChat] Error sending Telegram alert for message:', err);
      }
    })();

    return ResponseWrapper.success({ messageId });
  } catch (error) {
    console.error('Send message error:', error);
    return ResponseWrapper.serverError('Failed to send message', error);
  }
}

export const GET = withRateLimit(getMessagesHandler, {
  tag: 'support_chat_messages_get',
  limit: 120,
  windowMs: 60 * 1000,
});

export const POST = withRateLimit(postMessageHandler, {
  tag: 'support_chat_messages_post',
  limit: 30,
  windowMs: 60 * 1000,
});
