import { getTelegramConfig } from '@/lib/telegram/config';
import { callTelegramApi } from '@/lib/telegram/telegram-client';
import { maskPhone, maskEmail, maskAddress, maskFullName } from '@/lib/security/pii-mask';
import { telegramQueue, TelegramJobData } from '@/lib/queues/queue';

/**
 * Chuẩn hóa ký tự đặc biệt cho Telegram HTML parse mode
 */
export function escapeHtml(str: string | number | null | undefined): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function formatVietnamDateTime(date?: Date | string | number | null): string {
  const d = date ? new Date(date) : new Date();
  return d.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
}

/**
 * Gửi thông báo tới toàn bộ Nhân viên ĐÃ ĐĂNG NHẬP & ĐƯỢC CẤP QUYỀN trên Telegram
 */
export async function sendTelegramMessage(
  message: string,
  replyMarkup?: any,
  requiredPermissions?: string | string[]
) {
  const config = await getTelegramConfig();
  if (!config.enabled) return false;

  // Lấy danh sách Chat ID của nhân viên ĐÃ ĐĂNG NHẬP và ĐƯỢC CẤP QUYỀN phù hợp
  const { getActiveStaffChatIds } = await import('@/lib/telegram/bot-auth');
  const staffChatIds = await getActiveStaffChatIds(requiredPermissions);

  // Gộp danh sách Chat ID:
  // 1. Quản trị viên được ủy quyền cấu hình trong Web Admin (authorizedChatIds)
  // 2. Nhân viên đang đăng nhập hợp lệ và có quyền tương ứng (staffChatIds)
  const chatIds = Array.from(
    new Set([...(config.authorizedChatIds || []).map(String), ...(staffChatIds || []).map(String)])
  ).filter(Boolean);

  if (!chatIds || chatIds.length === 0) {
    console.warn(
      `[Telegram Notification] Bỏ qua gửi tin nhắn: Không có Chat ID quản trị viên nào trong cấu hình hoặc nhân viên đăng nhập có quyền [${
        Array.isArray(requiredPermissions)
          ? requiredPermissions.join(', ')
          : requiredPermissions || 'all'
      }].`
    );
    return false;
  }

  const sendPromises = chatIds.map(async (chatId) => {
    try {
      const data = await callTelegramApi(
        'sendMessage',
        {
          chat_id: chatId,
          text: message,
          parse_mode: 'HTML',
          reply_markup: replyMarkup,
        },
        15000
      );

      if (data.ok) return true;

      // Fallback sang plain text nếu HTML có lỗi parse
      if (data.description && data.description.toLowerCase().includes('parse')) {
        console.warn(
          `[Telegram Util] HTML parse error for chat ${chatId}, fallback to plain text:`,
          data.description
        );
        const plainText = message.replace(/<[^>]*>/g, '');
        const retryData = await callTelegramApi(
          'sendMessage',
          {
            chat_id: chatId,
            text: plainText,
            reply_markup: replyMarkup,
          },
          15000
        );
        return !!retryData.ok;
      }
      return false;
    } catch (error) {
      console.error(`Failed to send Telegram message to chat ${chatId}:`, error);
      return false;
    }
  });

  const results = await Promise.all(sendPromises);
  return results.some(Boolean);
}

/**
 * Đưa thông báo vào hàng đợi BullMQ (Rate limit 25 msg/s + Exponential Retry)
 */
export async function queueTelegramMessage(
  message: string,
  replyMarkup?: any,
  requiredPermissions?: string | string[],
  options?: { silent?: boolean; priority?: number }
) {
  const config = await getTelegramConfig();
  if (!config.enabled) return false;

  const { getActiveStaffChatIds } = await import('@/lib/telegram/bot-auth');
  const staffChatIds = await getActiveStaffChatIds(requiredPermissions);

  const chatIds = Array.from(
    new Set([...(config.authorizedChatIds || []).map(String), ...(staffChatIds || []).map(String)])
  ).filter(Boolean);

  if (!chatIds || chatIds.length === 0) {
    return false;
  }

  const jobs = chatIds.map((chatId) => ({
    name: 'send-telegram-msg',
    data: {
      chatId,
      text: message,
      parse_mode: 'HTML' as const,
      reply_markup: replyMarkup,
      silent: options?.silent,
    },
    opts: {
      priority: options?.priority,
    },
  }));

  await telegramQueue.addBulk(jobs);
  return true;
}

/**
 * Cảnh báo hành động nhạy cảm của nhân viên / quản trị viên
 */
export async function notifySensitiveAction(data: {
  adminName: string;
  action: string;
  module: string;
  details?: string;
  ip?: string;
}) {
  const config = await getTelegramConfig();
  if (!config.notifications.securityAlert) return false;

  const message = `
🛡️ <b>[ CẢNH BÁO BẢO MẬT & QUẢN TRỊ ]</b>
────────────────
<b>Nhân viên:</b> ${escapeHtml(data.adminName)}
<b>Hành động:</b> <code>${escapeHtml(data.action)}</code>
<b>Module:</b> ${escapeHtml(data.module)}
<b>Thời gian:</b> ${new Date().toLocaleString('vi-VN')}
<b>IP:</b> ${escapeHtml(data.ip || 'Unknown')}
${data.details ? `\n<b>Chi tiết:</b> ${escapeHtml(data.details)}` : ''}
────────────────
<i>Vui lòng kiểm tra Audit Logs để biết thêm chi tiết.</i>
  `.trim();

  return sendTelegramMessage(message, undefined, ['read:audit_logs', 'read:settings', 'all']);
}

/**
 * Cảnh báo sản phẩm sắp hết hàng
 */
export async function notifyLowStock(data: {
  productName: string;
  size: string;
  currentStock: number;
  threshold?: number;
}) {
  const config = await getTelegramConfig();
  if (!config.notifications.lowStock) return false;

  const th = data.threshold ?? config.notifications.lowStockThreshold;
  if (data.currentStock > th) return false;

  const message = `
📦 <b>[ CẢNH BÁO KHO THẤP ]</b>
────────────────
<b>Sản phẩm:</b> ${escapeHtml(data.productName)}
<b>Size:</b> <code>${escapeHtml(data.size)}</code>
<b>Số lượng tồn:</b> <b>⚠️ ${data.currentStock} đôi</b> (Dưới ngưỡng ${th})
────────────────
<i>👉 Vui lòng lên kế hoạch nhập hàng để tránh đứt gãy kinh doanh.</i>
  `.trim();

  return sendTelegramMessage(message, undefined, [
    'manage_inventory',
    'manage:inventory',
    'read:inventory',
    'all',
  ]);
}

/**
 * Thông báo khi có đơn hàng mới phát sinh (Checkout)
 */
export async function notifyNewOrder(data: {
  orderNumber: string;
  totalAmount: number;
  paymentMethod?: string;
  customerName?: string;
  phone?: string;
  itemCount?: number;
  shippingAddress?: string;
}) {
  const config = await getTelegramConfig();
  if (!config.notifications.newOrder) return false;

  const minVal = config.notifications.minOrderValueAlert || 0;
  if (minVal > 0 && data.totalAmount < minVal) return false;

  const formattedTotal = Number(data.totalAmount || 0).toLocaleString('vi-VN');
  const paymentMethodNames: Record<string, string> = {
    cod: 'Thanh toán khi nhận hàng (COD)',
    sepay: 'Chuyển khoản VietQR (SePay)',
    vnpay: 'Cổng thanh toán VNPAY',
    momo: 'Ví điện tử MoMo',
    bank_transfer: 'Chuyển khoản Ngân hàng',
  };
  const methodName =
    paymentMethodNames[data.paymentMethod || 'cod'] || data.paymentMethod?.toUpperCase() || 'COD';

  const message = `
🛍️ <b>[ ĐƠN HÀNG MỚI PHÁT SINH ]</b>
────────────────
<b>Mã đơn hàng:</b> <code>#${escapeHtml(data.orderNumber)}</code>
<b>Tổng thanh toán:</b> <b>${formattedTotal}₫</b>
<b>Phương thức:</b> ${escapeHtml(methodName)}
${data.customerName ? `<b>Khách hàng:</b> ${escapeHtml(maskFullName(data.customerName))}\n` : ''}${data.phone ? `<b>Số điện thoại:</b> <code>${escapeHtml(maskPhone(data.phone))}</code>\n` : ''}${data.itemCount ? `<b>Số lượng:</b> ${data.itemCount} sản phẩm\n` : ''}${data.shippingAddress ? `<b>Địa chỉ:</b> ${escapeHtml(maskAddress(data.shippingAddress))}\n` : ''}<b>Thời gian:</b> ${formatVietnamDateTime()}
────────────────
<i>👉 Bạn có thể bấm nút bên dưới để duyệt đơn nhanh hoặc kiểm tra chi tiết.</i>
  `.trim();

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: `✅ Duyệt Đơn #${data.orderNumber}`, callback_data: `confirm_${data.orderNumber}` },
        { text: `👁️ Chi Tiết`, callback_data: `view_order_${data.orderNumber}` },
      ],
      [
        { text: '🛒 5 Đơn Mới Nhất', callback_data: 'cmd_donmoi' },
        { text: '⏳ Đơn Chờ Duyệt', callback_data: 'cmd_orders_pending' },
      ],
    ],
  };

  return sendTelegramMessage(message, replyMarkup, [
    'manage_orders',
    'manage:orders',
    'read:orders',
    'all',
  ]);
}

/**
 * Thông báo khi nhận được thanh toán thành công (Tiền về tài khoản)
 */
export async function notifyPaymentReceived(data: {
  orderNumber: string;
  amount: number;
  gateway: string;
  transactionId?: string;
  accountNumber?: string;
  content?: string;
}) {
  const config = await getTelegramConfig();
  if (!config.notifications.paymentReceived) return false;

  const formattedAmount = Number(data.amount || 0).toLocaleString('vi-VN');

  const message = `
💰 <b>[ TING TING! TIỀN VỀ TÀI KHOẢN ]</b>
────────────────
<b>Mã đơn hàng:</b> <code>#${escapeHtml(data.orderNumber)}</code>
<b>Số tiền thực nhận:</b> <b>+${formattedAmount}₫</b>
<b>Cổng thanh toán:</b> ${escapeHtml(data.gateway)}
${data.transactionId ? `<b>Mã GD / Tham chiếu:</b> <code>${escapeHtml(data.transactionId)}</code>\n` : ''}${data.accountNumber ? `<b>Tài khoản nhận:</b> ${escapeHtml(data.accountNumber)}\n` : ''}${data.content ? `<b>Nội dung:</b> <code>${escapeHtml(data.content)}</code>\n` : ''}<b>Thời gian:</b> ${formatVietnamDateTime()}
────────────────
<i>✅ Đơn hàng đã tự động chuyển sang trạng thái: <b>ĐÃ THANH TOÁN</b>.</i>
  `.trim();

  const replyMarkup = {
    inline_keyboard: [
      [
        {
          text: `👁️ Xem Đơn #${data.orderNumber}`,
          callback_data: `view_order_${data.orderNumber}`,
        },
        { text: `✅ Duyệt Đơn`, callback_data: `confirm_${data.orderNumber}` },
      ],
    ],
  };

  return sendTelegramMessage(message, replyMarkup, [
    'manage_orders',
    'manage:orders',
    'view_reports',
    'read:reports',
    'all',
  ]);
}

/**
 * Thông báo khi có yêu cầu Đổi trả hoặc Hoàn tiền (RMA)
 */
export async function notifyRMARequest(data: {
  requestCode: string;
  type: string;
  customerName?: string;
  reason: string;
}) {
  const config = await getTelegramConfig();
  if (!config.notifications.returnExchange) return false;

  const message = `
🔄 <b>[ YÊU CẦU ĐỔI TRẢ HÀNG MỚI (RMA) ]</b>
────────────────
<b>Mã yêu cầu:</b> <code>#${escapeHtml(data.requestCode)}</code>
<b>Loại yêu cầu:</b> <b>${escapeHtml(data.type)}</b>
${data.customerName ? `<b>Khách hàng:</b> ${escapeHtml(data.customerName)}\n` : ''}<b>Lý do:</b> <i>"${escapeHtml(data.reason)}"</i>
<b>Thời gian:</b> ${formatVietnamDateTime()}
────────────────
<i>👉 Vui lòng đăng nhập Admin > Đổi Trả Hàng hoặc gõ <code>/rma</code> để xử lý.</i>
  `.trim();

  return sendTelegramMessage(message, undefined, [
    'manage_orders',
    'manage:orders',
    'read:returns',
    'read:refunds',
    'all',
  ]);
}

/**
 * Cảnh báo khi có đánh giá tiêu cực (sao <= 3)
 */
export async function notifyNegativeReview(data: {
  productName: string;
  rating: number;
  customerName?: string;
  comment?: string;
  reviewId: number;
}) {
  const config = await getTelegramConfig();
  if (!config.notifications.negativeReview) return false;

  const stars = '⭐'.repeat(Math.max(1, Math.min(5, data.rating)));
  const message = `
⚠️ <b>[ CẢNH BÁO ĐÁNH GIÁ TIÊU CỰC ]</b>
────────────────
<b>Sản phẩm:</b> ${escapeHtml(data.productName)}
<b>Đánh giá:</b> ${stars} (${data.rating}/5 sao)
${data.customerName ? `<b>Khách hàng:</b> ${escapeHtml(data.customerName)}\n` : ''}<b>Mã đánh giá:</b> <code>#${data.reviewId}</code>
${data.comment ? `<b>Nội dung:</b> <i>"${escapeHtml(data.comment)}"</i>\n` : ''}<b>Thời gian:</b> ${new Date().toLocaleString('vi-VN')}
────────────────
<i>👉 Vui lòng vào Quản trị > Đánh Giá hoặc gõ <code>/reviews</code> để phản hồi khách hàng kịp thời.</i>
  `.trim();

  return sendTelegramMessage(message, undefined, ['manage_products', 'read:reviews', 'all']);
}

/**
 * Thông báo khi có tin nhắn mới từ khách hàng trong Live Chat (Chatbox)
 */
export async function notifyNewSupportMessage(data: {
  chatId: number;
  customerName?: string;
  email?: string;
  phone?: string;
  message: string;
}) {
  const message = `
💬 <b>[ TIN NHẮN MỚI TỪ KHÁCH HÀNG (LIVE CHAT) ]</b>
────────────────
👤 <b>Khách hàng:</b> <b>${escapeHtml(data.customerName ? maskFullName(data.customerName) : 'Khách vãng lai')}</b>
${data.phone ? `📞 <b>SĐT:</b> <code>${escapeHtml(maskPhone(data.phone))}</code>\n` : ''}${data.email ? `📧 <b>Email:</b> <code>${escapeHtml(maskEmail(data.email))}</code>\n` : ''}💬 <b>Nội dung:</b>
<i>"${escapeHtml(data.message)}"</i>
────────────────
<i>👉 Bạn có thể trả lời trực tiếp cho khách ngay tại đây:</i>
<code>/reply ${data.chatId} &lt;Nội dung trả lời&gt;</code>
  `.trim();

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: `💬 Nhắn Cho Khách #${data.chatId}`, callback_data: `reply_prompt_${data.chatId}` },
        { text: `📜 Lịch Sử Chat`, callback_data: `history_chat_${data.chatId}` },
      ],
      [{ text: `🔒 Đóng Phiên Chat`, callback_data: `close_chat_${data.chatId}` }],
    ],
  };

  return sendTelegramMessage(message, replyMarkup, ['write:support', 'read:support', 'all']);
}
