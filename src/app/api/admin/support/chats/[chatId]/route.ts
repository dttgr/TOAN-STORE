import { NextRequest } from 'next/server';
import {
  getSupportChat,
  assignChatToAdmin,
  createSupportMessage,
  updateChatStatus,
  markMessagesAsRead,
} from '@/lib/db/supportChat';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { withRateLimit } from '@/lib/api/with-rate-limit';
import { logAdminAction } from '@/lib/db/repositories/audit';
import {
  SUPPORT_MESSAGE_MAX_LENGTH,
  cleanSupportText,
  isValidSupportImageUrl,
} from '@/lib/support/chat-validation';
import { getRedis } from '@/lib/redis/redis';

/**
 * API Lấy chi tiết lịch sử trò chuyện (Messages) của một phiên chat.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const admin = await requirePermission('read:support');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xem chat hỗ trợ');
    }
    const { chatId: chatIdStr } = await params;
    const chatId = parseInt(chatIdStr);
    if (!Number.isInteger(chatId) || chatId <= 0) {
      return ResponseWrapper.badRequest('Invalid chatId');
    }

    const chat = await getSupportChat(chatId);
    if (!chat) {
      return ResponseWrapper.notFound('Chat not found');
    }

    return ResponseWrapper.success({ chat });
  } catch (error) {
    console.error('Get chat details error:', error);
    return ResponseWrapper.serverError('Failed to get chat details', error);
  }
}

/**
 * API Xử lý hành động trong phiên Chat.
 * Hành động:
 * 1. `assign`: Gán phiên chat cho một nhân viên hỗ trợ.
 * 2. `send_message`: Gửi tin nhắn trả lời từ Admin (kèm ảnh nếu có).
 * 3. `resolve`: Đóng phiên chat sau khi hỗ trợ xong.
 */
async function adminChatActionHandler(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const admin = await requirePermission('write:support');
    if (!admin) {
      return ResponseWrapper.forbidden('Bạn không có quyền xử lý chat hỗ trợ');
    }
    const { chatId: chatIdStr } = await params;
    const chatId = parseInt(chatIdStr);
    if (!Number.isInteger(chatId) || chatId <= 0) {
      return ResponseWrapper.badRequest('Invalid chatId');
    }

    const body = await request.json();
    const { action, imageUrl } = body;
    const message = cleanSupportText(body.message);

    const chat = await getSupportChat(chatId);
    if (!chat) {
      return ResponseWrapper.notFound('Chat not found');
    }

    switch (action) {
      case 'assign':
        await assignChatToAdmin(chatId, Number(admin.userId));
        await markMessagesAsRead(chatId, 'customer');
        await logAdminAction(
          admin.userId,
          'SUPPORT_ASSIGN_CHAT',
          'support_chats',
          chatId,
          { previousAdmin: chat.assignedAdminId },
          { assignedAdminId: admin.userId },
          request
        );
        return ResponseWrapper.success(null, 'Chat assigned successfully');

      case 'send_message':
        if (chat.status === 'resolved' || chat.status === 'closed') {
          return ResponseWrapper.error(
            'Phiên hỗ trợ này đã kết thúc. Không thể gửi thêm tin nhắn.',
            400
          );
        }
        if ((!message || !message.trim()) && !imageUrl) {
          return ResponseWrapper.error('Message or image is required', 400);
        }
        if (message.length > SUPPORT_MESSAGE_MAX_LENGTH) {
          return ResponseWrapper.error(
            `Tin nhắn không được vượt quá ${SUPPORT_MESSAGE_MAX_LENGTH} ký tự`,
            400
          );
        }
        if (!isValidSupportImageUrl(imageUrl)) {
          return ResponseWrapper.error('Image URL không hợp lệ', 400);
        }
        const messageId = await createSupportMessage({
          chatId,
          senderType: 'admin',
          senderId: Number(admin.userId),
          message,
          imageUrl,
        });

        // Publish to Redis support-messages channel for real-time WebSocket delivery
        void (async () => {
          try {
            const redis = getRedis();
            await redis.publish(
              'support-messages',
              JSON.stringify({
                id: messageId,
                chatId,
                sender_type: 'admin',
                senderType: 'admin',
                message,
                image_url: imageUrl || undefined,
                is_read: false,
                created_at: new Date().toISOString(),
                sender_first_name: admin.email?.split('@')[0] || 'Admin',
                sender_last_name: '',
              })
            );
          } catch (e) {
            console.error('[AdminSupport] Redis publish error:', e);
          }
        })();

        await logAdminAction(
          admin.userId,
          'SUPPORT_SEND_MESSAGE',
          'support_chats',
          chatId,
          null,
          { messageId, hasImage: !!imageUrl },
          request
        );
        return ResponseWrapper.success({ messageId }, 'Message sent successfully');

      case 'resolve':
        await updateChatStatus(chatId, 'resolved');

        // Bắn realtime để khóa chatbox khách hàng ngay lập tức
        void (async () => {
          try {
            const redis = getRedis();
            await redis.publish(
              'support-messages',
              JSON.stringify({
                type: 'chat-status-updated',
                id: Date.now(),
                chatId,
                status: 'resolved',
                chatStatus: 'resolved',
                sender_type: 'admin',
                senderType: 'admin',
                message: '🔔 Phiên hỗ trợ trực tuyến đã hoàn tất. Cảm ơn quý khách đã liên hệ!',
                is_read: false,
                created_at: new Date().toISOString(),
                sender_first_name: 'Hệ thống CSKH',
                sender_last_name: '',
              })
            );
          } catch (e) {
            console.error('[AdminSupport] Redis resolve publish error:', e);
          }
        })();

        await logAdminAction(
          admin.userId,
          'SUPPORT_RESOLVE_CHAT',
          'support_chats',
          chatId,
          { previousStatus: chat.status },
          { status: 'resolved' },
          request
        );
        return ResponseWrapper.success(null, 'Chat resolved successfully');

      default:
        return ResponseWrapper.error('Invalid action', 400);
    }
  } catch (error) {
    console.error('Admin chat action error:', error);
    return ResponseWrapper.serverError('Failed to perform action', error);
  }
}

export const POST = withRateLimit(adminChatActionHandler, {
  tag: 'admin_support_chat_action',
  limit: 60,
  windowMs: 60 * 1000,
});
