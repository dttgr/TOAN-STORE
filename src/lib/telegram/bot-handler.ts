import { db } from '@/lib/db/drizzle';
import {
  orders,
  orderItems,
  inventory,
  productVariants,
  products,
  users,
  vouchers,
  refundRequests,
  purchaseOrders,
  productReviews,
  adminActivityLogs,
  adminUsers,
  inventoryLogs,
  categories,
  warehouses,
  suppliers,
  combos,
  flashSales,
  giftCards,
  giftCardTransactions,
  banners,
  supportChats,
  contactMessages,
  roles,
  ipBlocklist,
  news,
  faqs,
  purchaseOrderItems,
  dataRequests,
} from '@/lib/db/schema';
import { eq, and, sql, desc, gte, or, like, isNull, isNotNull } from 'drizzle-orm';
import { updateOrderStatus, cancelOrder } from '@/lib/db/repositories/order';
import { updateRefundStatus } from '@/lib/db/repositories/refund';
import { IpBlocklistRepository } from '@/lib/db/repositories/ip-blocklist';
import {
  createSupportMessage,
  getSupportChat,
  getSupportMessages,
  updateChatStatus,
  markMessagesAsRead,
} from '@/lib/db/supportChat';
import { eventBus } from '@/lib/events/eventBus';
import { getRedis } from '@/lib/redis/redis';
import { decrypt, encrypt, hashEmail, hashGiftCard } from '@/lib/security/encryption';
import { createNotification } from '@/lib/notifications/notifications';
import { sendOrderCancelledEmail } from '@/lib/mail/email-templates';
import { getTelegramConfig } from '@/lib/telegram/config';
import {
  getStaffSession,
  loginStaff,
  logoutStaff,
  hasStaffPermission,
  logBotOperation,
  BotStaffSession,
  hasPendingStaff2FA,
  verifyStaff2FA,
  clearPendingStaff2FA,
  BotStaffLoginResult,
} from '@/lib/telegram/bot-auth';
import {
  callTelegramApi,
  answerCallbackQuery,
  sendChatAction,
} from '@/lib/telegram/telegram-client';
import {
  ADMIN_CATEGORIES,
  ALL_ADMIN_PAGES,
  findAdminPage,
  getPagesByCategory,
  AdminCategory,
  AdminPage,
} from '@/lib/telegram/admin-directory';
import {
  handleReportsAnalytics,
  handlePaymentSettings,
  handleRefunds,
  handleAutomation,
  handleStores,
  handleStoreToggle,
  handleSizeCharts,
  handleWishlist,
  handleReferrals,
  handleNewsletterMarketing,
  handleNewsContent,
  handleMediaLibrary,
  handleContactInbox,
  handleContactMarkRead,
  handleFAQs,
  handleCareers,
  handleMenus,
  handleStaticPages,
  handleSEOMonitor,
  handleTelegramSettings,
  handleNotificationsBroadcast,
  handleBroadcastCommand,
  handleTriggerAutoScan,
} from '@/lib/telegram/omni-handlers';

interface TelegramMessage {
  message_id: number;
  from?: { id: number; first_name?: string; username?: string };
  chat: { id: number; type: string };
  text?: string;
  date: number;
  reply_to_message?: TelegramMessage;
}

interface TelegramCallbackQuery {
  id: string;
  from: { id: number; first_name?: string };
  message?: TelegramMessage;
  data?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

/**
 * Chuẩn hóa chuỗi an toàn cho Telegram HTML parse mode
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

/**
 * Định dạng thời gian chuẩn múi giờ Việt Nam (Asia/Ho_Chi_Minh - GMT+7)
 * Đảm bảo khớp 100% với Admin Web kể cả khi worker chạy trong Docker UTC
 */
export function formatVietnamTime(date?: Date | string | number | null): string {
  const d = date ? new Date(date) : new Date();
  return d.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
}

export function formatVietnamDateTime(date?: Date | string | number | null): string {
  const d = date ? new Date(date) : new Date();
  return d.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
}

export function formatVietnamDate(date?: Date | string | number | null): string {
  const d = date ? new Date(date) : new Date();
  return d.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
}

/**
 * Gửi tin nhắn phản hồi tới Telegram Chat (kèm cơ chế Auto Fallback & Keep-Alive Socket Pool)
 */
export async function sendTelegramResponse(
  chatId: number | string,
  text: string,
  replyMarkup?: any
) {
  try {
    const data = await callTelegramApi(
      'sendMessage',
      {
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        reply_markup: replyMarkup,
      },
      15000
    );

    if (data.ok) return true;

    // Fallback thông minh: nếu lỗi phân tích HTML, tự động strip tag HTML và gửi dạng text thuần
    if (data.description && data.description.toLowerCase().includes('parse')) {
      console.warn('[Telegram Bot] HTML parse error, fallback to plain text:', data.description);
      const plainText = text.replace(/<[^>]*>/g, '');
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

    console.warn('[Telegram Bot] Send message warning:', data.description);
    return false;
  } catch (err) {
    console.error('[Telegram Bot] Send message error:', err);
    return false;
  }
}

/**
 * Xóa tin nhắn bảo mật (như tin nhắn chứa mật khẩu login)
 */
async function deleteTelegramMessage(chatId: number | string, messageId: number) {
  try {
    await callTelegramApi(
      'deleteMessage',
      {
        chat_id: chatId,
        message_id: messageId,
      },
      5000
    );
  } catch {
    // Silent fail if bot doesn't have delete permission
  }
}

/**
 * Tạo Bàn phím nhanh (Reply Keyboard) ĐỘNG THEO PHÂN QUYỀN NHÂN VIÊN
 */
export async function getDynamicReplyKeyboard(session: BotStaffSession | null): Promise<any> {
  // 1. Chưa đăng nhập: Chỉ hiện nút đăng nhập & hướng dẫn
  if (!session) {
    return {
      keyboard: [[{ text: '🔐 Đăng Nhập Nhân Viên' }, { text: 'ℹ️ Hướng Dẫn' }]],
      resize_keyboard: true,
      is_persistent: true,
    };
  }

  // 2. Đã đăng nhập: Lọc nút bấm dựa theo quyền thực tế
  const config = await getTelegramConfig();
  const rawButtons = config.quickButtons || [];

  const filteredButtons = rawButtons.filter((btn) => {
    if (!btn.enabled) return false;

    // Kiểm tra quyền theo từng nút
    if (btn.id === 'revenue') {
      return hasStaffPermission(session, ['view_reports', 'read:reports', 'view:analytics', 'all']);
    }
    if (btn.id === 'orders_recent' || btn.id === 'orders_pending') {
      return hasStaffPermission(session, ['manage_orders', 'manage:orders', 'read:orders', 'all']);
    }
    if (btn.id === 'rma') {
      return hasStaffPermission(session, ['manage_orders', 'manage:orders', 'read:returns', 'all']);
    }
    if (btn.id === 'inventory') {
      return hasStaffPermission(session, [
        'manage_inventory',
        'manage:inventory',
        'read:inventory',
        'view_products',
        'all',
      ]);
    }
    if (btn.id === 'stores') {
      return hasStaffPermission(session, [
        'manage_settings',
        'read:settings',
        'manage_inventory',
        'all',
      ]);
    }
    if (btn.id === 'broadcast') {
      return hasStaffPermission(session, ['manage_settings', 'read:settings', 'all']);
    }
    if (btn.id === 'po') {
      return hasStaffPermission(session, [
        'manage_inventory',
        'manage:inventory',
        'read:suppliers',
        'all',
      ]);
    }
    if (btn.id === 'top_users') {
      return hasStaffPermission(session, ['manage_users', 'read:users', 'all']);
    }
    if (btn.id === 'top_products') {
      return hasStaffPermission(session, ['view_products', 'manage_products', 'all']);
    }
    if (btn.id === 'vouchers') {
      return hasStaffPermission(session, ['manage_products', 'read:vouchers', 'all']);
    }
    if (btn.id === 'support') {
      return hasStaffPermission(session, ['write:support', 'read:support', 'all']);
    }
    if (btn.id === 'reviews') {
      return hasStaffPermission(session, ['manage_products', 'read:reviews', 'all']);
    }
    if (btn.id === 'system_health') {
      return hasStaffPermission(session, ['read:settings', 'read:audit_logs', 'all']);
    }
    if (btn.id === 'omni_47') {
      return true;
    }
    return true; // menu hoặc nút chung
  });

  const rows: any[][] = [];
  for (let i = 0; i < filteredButtons.length; i += 2) {
    const row = [{ text: filteredButtons[i].label }];
    if (i + 1 < filteredButtons.length) {
      row.push({ text: filteredButtons[i + 1].label });
    }
    rows.push(row);
  }

  // Luôn thêm hàng cuối: Hồ Sơ Cá Nhân & Đăng Xuất
  rows.push([{ text: '👤 Hồ Sơ Của Tôi' }, { text: '🚪 Đăng Xuất' }]);

  return {
    keyboard: rows,
    resize_keyboard: true,
    is_persistent: true,
  };
}

/**
 * Menu chính: Phân hệ Phân quyền Đa cấp (Toàn bộ 7 Cụm Nghiệp Vụ)
 */
export function getEnterpriseMenuKeyboard(session: BotStaffSession | null) {
  if (!session) {
    return {
      inline_keyboard: [[{ text: '🔐 Đăng Nhập Nhân Viên', callback_data: 'cmd_prompt_login' }]],
    };
  }

  const buttons: any[] = [];

  // NÚT ĐẶC BIỆT: Bản đồ toàn diện 47 Phân hệ Admin
  buttons.push([{ text: '📚 BẢN ĐỒ TOÀN DIỆN 47 PHÂN HỆ ADMIN 🌐', callback_data: 'cmd_omni_47' }]);

  // Hàng 1: 📊 Tài chính & 🛒 Đơn hàng
  const row1: any[] = [];
  if (hasStaffPermission(session, ['view_reports', 'read:reports', 'view:analytics', 'all'])) {
    row1.push({ text: '📊 1. Tài Chính & AI', callback_data: 'cmd_finance_hub' });
  }
  if (hasStaffPermission(session, ['manage_orders', 'manage:orders', 'read:orders', 'all'])) {
    row1.push({ text: '🛒 2. Đơn Hàng & Hậu Cần', callback_data: 'cmd_orders_hub' });
  }
  if (row1.length > 0) buttons.push(row1);

  // Hàng 2: 📦 Kho bãi & 👥 Khách hàng
  const row2: any[] = [];
  if (
    hasStaffPermission(session, [
      'manage_inventory',
      'manage:inventory',
      'read:inventory',
      'view_products',
      'all',
    ])
  ) {
    row2.push({ text: '📦 3. Kho Bãi & Cửa Hàng', callback_data: 'cmd_inventory_hub' });
  }
  if (
    hasStaffPermission(session, [
      'manage_users',
      'read:users',
      'manage_products',
      'read:reviews',
      'all',
    ])
  ) {
    row2.push({ text: '👥 4. Khách Hàng & CRM', callback_data: 'cmd_crm_hub' });
  }
  if (row2.length > 0) buttons.push(row2);

  // Hàng 3: ⚡ Marketing & 📰 Nội dung
  const row3: any[] = [];
  if (hasStaffPermission(session, ['manage_products', 'read:vouchers', 'all'])) {
    row3.push({ text: '⚡ 5. Marketing & Bán Hàng', callback_data: 'cmd_marketing_hub' });
  }
  if (hasStaffPermission(session, ['manage_settings', 'read:settings', 'manage_products', 'all'])) {
    row3.push({ text: '📰 6. Nội Dung & Media', callback_data: 'cmd_content_hub' });
  }
  if (row3.length > 0) buttons.push(row3);

  // Hàng 4: 🛡️ Hệ thống & Bảo mật
  if (hasStaffPermission(session, ['read:settings', 'read:audit_logs', 'all'])) {
    buttons.push([{ text: '🛡️ 7. Hệ Thống & Bảo Mật', callback_data: 'cmd_system_hub' }]);
  }

  // Hàng 5: Nút tắt trực tiếp phân hệ hot (Chuỗi Cửa Hàng & Phát Broadcast Web)
  buttons.push([
    { text: '🏪 Chuỗi Cửa Hàng', callback_data: 'view_page_stores' },
    { text: '📢 Phát Broadcast Web', callback_data: 'view_page_notifications' },
  ]);

  // Hàng điều khiển
  buttons.push([
    { text: '👤 Hồ Sơ', callback_data: 'cmd_whoami' },
    { text: '🚪 Đăng Xuất', callback_data: 'cmd_logout' },
    { text: '🔄 Làm Mới', callback_data: 'cmd_menu' },
  ]);

  return { inline_keyboard: buttons };
}

/**
 * 1. Xử lý lệnh Menu / Start
 */
async function handleMenu(chatId: number | string, senderName?: string) {
  const session = await getStaffSession(chatId);
  const replyKb = await getDynamicReplyKeyboard(session);

  if (!session) {
    const text = `
👋 <b>Xin chào ${senderName ? `<b>${escapeHtml(senderName)}</b>` : 'Quý khách / Quản trị viên'}!</b>
Chào mừng bạn đến với <b>Hệ thống Trợ lý Tự Động TOAN STORE</b> (Nike Store Vietnam).

Bot hỗ trợ 2 phân hệ hoạt động chính:
• 🔍 <b>Tra cứu công khai:</b> Tra cứu đơn hàng, tra cứu SĐT/Email khách hàng, xem danh sách showroom (<code>/stores</code>), bảng size chuẩn (<code>/size</code>), hỏi đáp (<code>/faq</code>).
• 💼 <b>Điều hành quản trị:</b> Dành cho nhân viên kiểm soát doanh thu, duyệt đơn, kho bãi, CSKH, phát thông báo broadcast.

👇 <b>Chạm vào bàn phím nhanh bên dưới để bắt đầu:</b>
• Bấm <b>🔐 Đăng Nhập Nhân Viên</b> để đăng nhập hệ thống.
• Bấm <b>ℹ️ Hướng Dẫn</b> để xem cẩm nang hướng dẫn sử dụng bot chi tiết.
    `.trim();

    const inlineKb = {
      inline_keyboard: [
        [
          { text: '🔐 Đăng Nhập Nhân Viên', callback_data: 'cmd_prompt_login' },
          { text: 'ℹ️ Hướng Dẫn Chi Tiết', callback_data: 'cmd_help' },
        ],
        [
          { text: '🏪 Chuỗi Showroom', callback_data: 'view_page_stores' },
          { text: '📏 Bảng Chọn Size', callback_data: 'view_page_size_charts' },
        ],
      ],
    };

    await sendTelegramResponse(chatId, text, replyKb);
    await sendTelegramResponse(
      chatId,
      '👇 <b>Lựa chọn nhanh các tính năng công khai:</b>',
      inlineKb
    );
    return;
  }

  const roleBadge = (session.roleName || 'STAFF').toUpperCase();
  const text = `
👋 <b>Xin chào ${session.fullName}!</b>
Vai trò: <b>${roleBadge}</b> | Trạng thái: 🟢 <b>ĐÃ XÁC THỰC</b>
────────────────
Hệ thống hỗ trợ <b>toàn bộ 47 phân hệ nghiệp vụ Web Admin</b> qua Telegram:
• <code>/admin &lt;tên_phân_hệ&gt;</code> - Mở trực tiếp bất kỳ trang nào (VD: <code>/admin stores</code>, <code>/admin wishlist</code>, <code>/admin size</code>, <code>/admin faq</code>, <code>/admin seo</code>)
• <code>/stores</code> - Quản lý chuỗi chi nhánh showroom & bật/tắt mở cửa
• <code>/broadcast &lt;tiêu đề&gt; | &lt;nội dung&gt;</code> - Phát thông báo toàn website
• <code>/pages</code> hoặc <code>/47</code> - Xem bản đồ toàn diện 47 phân hệ
• <code>/baocao</code> - Báo cáo doanh thu & KPIs
• <code>/whoami</code> - Xem phân quyền tài khoản | <code>/logout</code> - Đăng xuất
────────────────
👇 <i>Chạm vào các cụm phân hệ hoặc nút phím tắt bên dưới để điều hành:</i>
  `.trim();

  await sendTelegramResponse(chatId, text, replyKb);
  await sendTelegramResponse(
    chatId,
    '👇 <b>Bảng điều khiển các phân hệ được cấp quyền:</b>',
    getEnterpriseMenuKeyboard(session)
  );
}

/**
 * 1.1 Xử lý Lệnh Hướng Dẫn (/help, /huongdan, nút 'ℹ️ Hướng Dẫn', callback 'cmd_help')
 */
async function handleHelp(chatId: number | string, senderName?: string) {
  const session = await getStaffSession(chatId);
  const replyKb = await getDynamicReplyKeyboard(session);

  const text = `
📖 <b>CẨM NANG HƯỚNG DẪN SỬ DỤNG BOT TOAN STORE</b>
────────────────
Chào mừng ${senderName ? `<b>${escapeHtml(senderName)}</b>` : 'bạn'} đến với Trợ lý Điều Hành & Tra Cứu Tự Động của Hệ Thống <b>TOAN STORE</b>.

🔍 <b>1. TÍNH NĂNG CÔNG KHAI (KHÔNG CẦN ĐĂNG NHẬP):</b>
<i>Dành cho tất cả khách hàng và người dùng tra cứu nhanh chóng:</i>
• 📦 <b>Tra cứu đơn hàng:</b> Gửi trực tiếp mã đơn hàng vào khung chat.
  <i>Ví dụ:</i> <code>#TS-260907-001</code>, <code>TS-123456</code>, <code>ORD-1002</code>, <code>#8888</code>
• 👤 <b>Tra cứu thông tin khách hàng:</b> Gửi số điện thoại hoặc email.
  <i>Ví dụ:</i> <code>0912345678</code> hoặc <code>khachhang@gmail.com</code>
• 🏪 <b>Chuỗi cửa hàng & Showroom:</b> Gõ <code>/stores</code> hoặc <code>/cuahang</code> để xem danh sách chi nhánh, giờ mở cửa và địa chỉ Google Maps.
• 📏 <b>Bảng size giày chuẩn Nike:</b> Gõ <code>/size</code> hoặc <code>/bangsize</code> để xem hướng dẫn chọn cỡ giày nam, nữ, trẻ em chuẩn US/UK/EU.
• ❓ <b>Hỏi đáp & Chính sách (FAQs):</b> Gõ <code>/faq</code> hoặc <code>/hoidap</code> để tra cứu chính sách đổi trả, bảo hành, vận chuyển.

🔐 <b>2. TÍNH NĂNG QUẢN TRỊ (DÀNH CHO NHÂN VIÊN & QUẢN LÝ):</b>
<i>Yêu cầu đăng nhập tài khoản nhân viên được cấp quyền:</i>
• 🔑 <b>Đăng nhập:</b> Bấm <b>🔐 Đăng Nhập Nhân Viên</b> hoặc gõ:
  <code>admin MatKhau@123</code> (hoặc <code>/login email@domain.com MatKhau@123</code>)
• 🛡️ <b>Xác thực 2 bước (2FA):</b> Gõ <code>/otp &lt;mã_6_số&gt;</code> hoặc gõ thẳng 6 số (VD: <code>458921</code>).
• 📊 <b>Báo cáo doanh thu & KPIs:</b> <code>/baocao</code> (hôm nay), <code>/baocao tuan</code> (tuần này), <code>/baocao thang</code> (tháng này).
• 🛒 <b>Xử lý đơn hàng:</b>
  - <code>/order pending</code> hoặc bấm <b>⏳ Chờ Duyệt</b>: Xem các đơn chờ duyệt.
  - <code>/order confirm &lt;mã_đơn&gt;</code>: Duyệt đơn hàng tức thì.
  - <code>/donmoi</code> hoặc bấm <b>🛒 5 Đơn Mới</b>: Xem các đơn mới nhất.
• 📦 <b>Kho hàng & Tồn kho:</b>
  - <code>/kho</code> hoặc bấm <b>📦 Kho Hàng</b>: Cảnh báo sản phẩm sắp hết tồn kho.
  - <code>/banchay</code> hoặc bấm <b>🔥 Bán Chạy</b>: Top sản phẩm bán chạy nhất.
• 🔄 <b>Đổi trả hàng (RMA):</b> <code>/rma</code> hoặc bấm <b>🔄 Đổi Trả RMA</b>: Xem và phê duyệt hoàn hàng/hoàn tiền.
• 🎟️ <b>Mã giảm giá & Thẻ quà tặng:</b>
  - <code>/voucher</code> hoặc bấm <b>🎟️ Voucher</b>: Quản lý danh sách voucher khuyến mãi.
  - <code>/giftcard</code>: Quản lý và tạo thẻ quà tặng điện tử.
• 💬 <b>Hỗ trợ Live Chat CSKH:</b>
  - <code>/support</code> hoặc bấm <b>💬 Live Chat CSKH</b>: Xem các phiên khách cần hỗ trợ.
  - <code>/reply &lt;id_phiên&gt; &lt;nội_dung&gt;</code>: Trả lời tin nhắn của khách trực tiếp từ bot.
• 📢 <b>Phát thông báo Broadcast:</b>
  - <code>/broadcast &lt;tiêu đề&gt; | &lt;nội dung&gt;</code>: Bắn thông báo nổi bật lên toàn bộ website.
• 🌐 <b>Toàn bộ 47 phân hệ Web Admin:</b>
  - <code>/pages</code> hoặc <code>/47</code>: Mở bản đồ 47 trang quản trị phân loại theo 7 cụm nghiệp vụ.
  - <code>/admin &lt;tên_phân_hệ&gt;</code>: Mở nhanh trang quản trị cụ thể (VD: <code>/admin stores</code>, <code>/admin seo</code>).
• 👤 <b>Hồ sơ tài khoản:</b> <code>/whoami</code>: Kiểm tra vai trò & danh sách quyền hạn RBAC.
• 🚪 <b>Đăng xuất an toàn:</b> <code>/logout</code>.

🤖 <b>3. TRỢ LÝ AI COPILOT (GEMINI AI):</b>
Sau khi đăng nhập, bạn có thể trò chuyện với Bot bằng ngôn ngữ tự nhiên:
<i>Ví dụ: "Hôm nay doanh thu thế nào?", "Có đơn hàng nào đang chờ duyệt?", "Sản phẩm nào sắp hết kho?"</i>
────────────────
💡 <i>Gõ <code>/menu</code> bất cứ lúc nào để mở bảng điều khiển chính!</i>
  `.trim();

  let inlineKb;
  if (!session) {
    inlineKb = {
      inline_keyboard: [
        [
          { text: '🔐 Đăng Nhập Nhân Viên Ngay', callback_data: 'cmd_prompt_login' },
          { text: '🏪 Danh Sách Showroom', callback_data: 'view_page_stores' },
        ],
        [
          { text: '📏 Bảng Chọn Size Giày', callback_data: 'view_page_size_charts' },
          { text: '❓ Bộ Câu Hỏi FAQs', callback_data: 'view_page_faqs' },
        ],
      ],
    };
  } else {
    inlineKb = {
      inline_keyboard: [
        [
          { text: '🎛️ Mở Menu Điều Hành', callback_data: 'cmd_menu' },
          { text: '📚 Bản Đồ 47 Phân Hệ', callback_data: 'cmd_omni_47' },
        ],
        [
          { text: '📊 Báo Cáo Doanh Thu', callback_data: 'cmd_baocao' },
          { text: '🛒 Đơn Hàng Chờ Duyệt', callback_data: 'cmd_orders_pending' },
        ],
      ],
    };
  }

  await sendTelegramResponse(chatId, text, replyKb);
  await sendTelegramResponse(chatId, '👇 <b>Các thao tác phím tắt nhanh:</b>', inlineKb);
}

/**
 * 2. Xử lý Đăng Nhập (/login <user> <pass> hoặc gõ thẳng <user> <pass>)
 */
async function handleLoginCommand(chatId: number | string, messageId: number, rawText: string) {
  const currentSession = await getStaffSession(chatId);
  const trimmed = rawText.trim();

  // Bóc tách chuỗi thông tin đăng nhập
  let afterCommand = trimmed;
  if (
    trimmed.toLowerCase().startsWith('/login ') ||
    trimmed.toLowerCase().startsWith('/dangnhap ')
  ) {
    afterCommand = trimmed.replace(/^\/(login|dangnhap)\s+/i, '').trim();
  } else if (
    trimmed.toLowerCase() === '/login' ||
    trimmed.toLowerCase() === '/dangnhap' ||
    trimmed.includes('Đăng Nhập')
  ) {
    afterCommand = '';
  }

  const firstSpaceIndex = afterCommand.search(/\s/);

  // Nếu không có mật khẩu (chỉ gõ /login hoặc bấm nút menu hoặc gõ 1 từ đơn lẻ)
  if (firstSpaceIndex === -1 || !afterCommand) {
    if (currentSession) {
      await sendTelegramResponse(
        chatId,
        `ℹ️ <b>BẠN HIỆN ĐANG ĐĂNG NHẬP:</b>\n` +
          `────────────────\n` +
          `👤 <b>Nhân viên:</b> ${escapeHtml(currentSession.fullName)}\n` +
          `📧 <b>Email:</b> <code>${escapeHtml(currentSession.email)}</code>\n` +
          `🔰 <b>Vai trò:</b> <b>${escapeHtml((currentSession.roleName || 'STAFF').toUpperCase())}</b>\n` +
          `────────────────\n` +
          `<i>👉 Nếu bạn muốn đổi sang tài khoản khác, bạn có thể gõ:</i>\n` +
          `<code>/login &lt;tài_khoản_mới&gt; &lt;mật_khẩu&gt;</code>\n` +
          `<i>hoặc gõ thẳng:</i> <code>&lt;tài_khoản_mới&gt; &lt;mật_khẩu&gt;</code>\n` +
          `<i>hoặc gõ <code>/logout</code> để đăng xuất phiên hiện tại trước.</i>`,
        {
          inline_keyboard: [
            [{ text: '👤 Xem Phân Quyền Hồ Sơ', callback_data: 'cmd_whoami' }],
            [{ text: '🚪 Đăng Xuất Tài Khoản', callback_data: 'cmd_logout' }],
          ],
        }
      );
      return;
    }

    await sendTelegramResponse(
      chatId,
      `🔐 <b>CỔNG ĐĂNG NHẬP NHÂN VIÊN & QUẢN TRỊ VIÊN</b>\n` +
        `────────────────\n` +
        `Hệ thống TOAN STORE hỗ trợ đăng nhập trực tiếp nhanh gọn, tự động bảo mật mật khẩu.\n\n` +
        `👉 <b>Vui lòng gửi tài khoản & mật khẩu theo 2 cách:</b>\n\n` +
        `• <b>Cách 1 (Nhanh nhất - Gõ thẳng):</b>\n` +
        `<code>&lt;tài_khoản_hoặc_email&gt; &lt;mật_khẩu&gt;</code>\n` +
        `<i>Ví dụ:</i> <code>admin MatKhau@123</code>\n` +
        `<i>hoặc:</i> <code>thanhtoan06092004@gmail.com MatKhau@123</code>\n\n` +
        `• <b>Cách 2 (Lệnh chuẩn):</b>\n` +
        `<code>/login &lt;tài_khoản_hoặc_email&gt; &lt;mật_khẩu&gt;</code>\n` +
        `<i>Ví dụ:</i> <code>/login admin MatKhau@123</code>\n` +
        `────────────────\n` +
        `🛡️ <b>Cơ chế an toàn & bảo mật:</b>\n` +
        `• <b>Tự động xóa mật khẩu:</b> Tin nhắn nhạy cảm chứa mật khẩu sẽ được hệ thống xóa ngay lập tức.\n` +
        `• <b>Bảo vệ 2 lớp (2FA):</b> Nếu tài khoản đã bật 2FA, bot sẽ yêu cầu nhập mã OTP (Google Authenticator hoặc Email).\n` +
        `• <b>Phân quyền RBAC:</b> Sau khi đăng nhập, bàn phím điều hành sẽ tự động mở khóa theo quyền hạn thực tế.`,
      {
        inline_keyboard: [
          [{ text: 'ℹ️ Xem Cẩm Nang Hướng Dẫn Sử Dụng Bot', callback_data: 'cmd_help' }],
        ],
      }
    );
    return;
  }

  const identifier = afterCommand.substring(0, firstSpaceIndex).trim();
  const password = afterCommand.substring(firstSpaceIndex).trim();

  // Xóa tin nhắn nhạy cảm của người dùng ngay lập tức
  await deleteTelegramMessage(chatId, messageId);

  const result: BotStaffLoginResult = await loginStaff(chatId, identifier, password);

  if (!result.success) {
    await sendTelegramResponse(chatId, `❌ <b>Đăng nhập thất bại:</b>\n${result.message}`);
    return;
  }

  // Nếu tài khoản kích hoạt bảo mật 2 bước (2FA)
  if (result.requires2FA) {
    const isTotp = result.twoFactorType === 'totp';
    const methodDesc = isTotp
      ? '📱 <b>Ứng dụng Google Authenticator (TOTP)</b>'
      : `📧 <b>Hộp thư Email:</b> <code>${escapeHtml(result.email || '')}</code>`;

    const text = `
🔐 <b>YÊU CẦU XÁC MINH 2 BƯỚC (2FA)</b>
────────────────
👤 <b>Quản trị viên:</b> ${escapeHtml(result.fullName || identifier)}
🔒 <b>Phương thức:</b> ${methodDesc}
⏱️ <b>Hiệu lực:</b> 5 phút

👉 <b>Vui lòng gửi mã xác thực 6 số theo 2 cách gọn gàng:</b>
• <b>Cách 1:</b> Gõ <code>/otp &lt;mã_6_số&gt;</code> (ví dụ: <code>/otp 458921</code>)
• <b>Cách 2:</b> Gõ thẳng 6 số: <code>458921</code>
────────────────
🔒 <i>Lưu ý: Tin nhắn chứa mã OTP sẽ được tự động xóa ngay lập tức để bảo vệ an toàn.</i>
    `.trim();

    await sendTelegramResponse(chatId, text);
    return;
  }

  const session = result.session!;
  const replyKb = await getDynamicReplyKeyboard(session);

  const isSwitchingAccount = currentSession && currentSession.adminId !== session.adminId;
  const switchNotice = isSwitchingAccount
    ? `\n🔄 <i>Đã kết thúc phiên của <b>${escapeHtml(currentSession.fullName)}</b> (${escapeHtml((currentSession.roleName || 'STAFF').toUpperCase())}) và chuyển sang tài khoản mới.</i>\n`
    : '';

  const text = `
🎉 <b>ĐĂNG NHẬP NHÂN VIÊN THÀNH CÔNG!</b>
────────────────
👤 <b>Nhân viên:</b> ${escapeHtml(session.fullName)}
📧 <b>Tài khoản:</b> <code>${escapeHtml(session.username)}</code> (${escapeHtml(session.email)})
🔰 <b>Vai trò:</b> <b>${escapeHtml((session.roleName || 'STAFF').toUpperCase())}</b>
🔑 <b>Phân quyền:</b> ${session.permissions.includes('*') ? '⭐ <b>Toàn quyền Quản trị tối cao (Super Admin)</b>' : `${session.permissions.length} quyền nghiệp vụ`}
⏱️ <b>Thời hạn phiên:</b> 24 giờ
────────────────${switchNotice}
<i>✅ Bàn phím điều hành và các chức năng đã được mở khóa theo đúng quyền hạn của bạn!</i>
  `.trim();

  await sendTelegramResponse(chatId, text, replyKb);
  await sendTelegramResponse(
    chatId,
    '👇 <b>Chọn phân hệ điều hành:</b>',
    getEnterpriseMenuKeyboard(session)
  );
}

/**
 * 2.1 Xử lý Xác thực 2 bước OTP (/otp <mã> hoặc gõ thẳng 6 số 458921)
 */
async function handleOtpCommand(chatId: number | string, messageId: number, rawOtp: string) {
  // Xóa tin nhắn chứa OTP ngay lập tức để bảo mật
  await deleteTelegramMessage(chatId, messageId);

  const trimmed = rawOtp.trim();
  const cleanOtp = trimmed.replace(/^\/otp\s*/i, '').trim();

  if (!/^\d{6}$/.test(cleanOtp)) {
    await sendTelegramResponse(
      chatId,
      `⚠️ <b>Mã OTP không đúng định dạng!</b>\nMã xác thực 2FA phải gồm 6 chữ số.\n\n<i>Ví dụ:</i> Gõ <code>/otp 458921</code> hoặc gõ thẳng <code>458921</code>`
    );
    return;
  }

  const result = await verifyStaff2FA(chatId, cleanOtp);

  if (!result.success) {
    await sendTelegramResponse(chatId, `❌ <b>Xác thực 2 bước thất bại:</b>\n${result.message}`);
    return;
  }

  const session = result.session!;
  const replyKb = await getDynamicReplyKeyboard(session);

  const text = `
🎉 <b>XÁC THỰC 2 BƯỚC & ĐĂNG NHẬP THÀNH CÔNG!</b>
────────────────
👤 <b>Nhân viên:</b> ${escapeHtml(session.fullName)}
📧 <b>Tài khoản:</b> <code>${escapeHtml(session.username)}</code> (${escapeHtml(session.email)})
🔰 <b>Vai trò:</b> <b>${escapeHtml((session.roleName || 'STAFF').toUpperCase())}</b>
🔑 <b>Phân quyền:</b> ${session.permissions.includes('*') ? '⭐ <b>Toàn quyền Quản trị tối cao (Super Admin)</b>' : `${session.permissions.length} quyền nghiệp vụ`}
⏱️ <b>Thời hạn phiên:</b> 24 giờ
────────────────
<i>✅ Bạn đã xác minh danh tính 2FA thành công và mở khóa toàn bộ quyền điều hành!</i>
  `.trim();

  await sendTelegramResponse(chatId, text, replyKb);
  await sendTelegramResponse(
    chatId,
    '👇 <b>Chọn phân hệ điều hành:</b>',
    getEnterpriseMenuKeyboard(session)
  );
}

/**
 * 3. Xử lý Đăng Xuất (/logout)
 */
async function handleLogoutCommand(chatId: number | string) {
  await logoutStaff(chatId);
  const replyKb = await getDynamicReplyKeyboard(null);

  const text = `
👋 <b>ĐÃ ĐĂNG XUẤT AN TOÀN!</b>
────────────────
Phiên làm việc trên thiết bị này đã được hủy. Mọi quyền truy cập dữ liệu nhạy cảm đã bị khóa lại.

<i>👉 Gõ <code>/login</code> nếu bạn muốn đăng nhập lại.</i>
  `.trim();

  await sendTelegramResponse(chatId, text, replyKb);
}

/**
 * 4. Xem Hồ Sơ & Quyền Hạn Hiện Tại (/whoami)
 */
async function handleWhoAmI(chatId: number | string) {
  const session = await getStaffSession(chatId);

  if (!session) {
    await sendTelegramResponse(
      chatId,
      '🔒 <b>Chưa đăng nhập!</b>\nVui lòng đăng nhập bằng lệnh: <code>/login &lt;tài_khoản&gt; &lt;mật_khẩu&gt;</code>'
    );
    return;
  }

  const hoursLeft = Math.max(0, Math.round((session.expiresAt - Date.now()) / (60 * 60 * 1000)));

  // Định dạng danh sách quyền hạn gọn gàng, tránh tràn tin nhắn
  let permsDisplay = '';
  if (
    session.permissions.includes('*') ||
    session.roleName === 'super_admin' ||
    session.roleName === 'admin'
  ) {
    permsDisplay = '⭐ <i>Toàn quyền Quản trị tối cao (Full Super Admin Access)</i>\n';
  } else {
    const total = session.permissions.length;
    const sample = session.permissions.slice(0, 15);
    permsDisplay =
      `<i>Được cấp <b>${total}</b> quyền nghiệp vụ, bao gồm:</i>\n` +
      sample.map((p) => `• <code>${p}</code>`).join('\n') +
      (total > 15 ? `\n<i>... và ${total - 15} quyền khác.</i>\n` : '\n');
  }

  const text = `
👤 <b>[ THÔNG TIN NHÂN VIÊN ĐANG ĐĂNG NHẬP ]</b>
────────────────
<b>Họ và tên:</b> ${session.fullName}
<b>Tên đăng nhập:</b> <code>${session.username}</code>
<b>Email:</b> <code>${session.email}</code>
<b>Vai trò:</b> <b>${(session.roleName || 'STAFF').toUpperCase()}</b>
<b>Thời hạn phiên còn:</b> <b>${hoursLeft} giờ</b>
────────────────
<b>Danh sách quyền được cấp:</b>
${permsDisplay}────────────────
<i>Gõ /logout để đăng xuất khỏi thiết bị này.</i>
  `.trim();

  await sendTelegramResponse(chatId, text, getEnterpriseMenuKeyboard(session));
}

// ─────────────────────────────────────────────────────────────────────────────
// CÁC HÀM XỬ LÝ PHÂN HỆ CÓ RBAC GUARD & AUDIT LOGGING
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Phân hệ Tài Chính (Yêu cầu quyền: view_reports / read:reports)
 */
async function handleBaoCao(chatId: number | string, period: 'today' | 'week' | 'month' = 'today') {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Báo cáo doanh thu & tài chính cửa hàng');
    return;
  }

  if (!hasStaffPermission(session, ['view_reports', 'read:reports', 'view:analytics', 'all'])) {
    await promptPermissionDenied(chatId, session, 'view_reports');
    return;
  }

  try {
    const startDate = new Date();
    let periodTitle = 'HÔM NAY';

    if (period === 'today') {
      startDate.setHours(0, 0, 0, 0);
      periodTitle = 'HÔM NAY (' + startDate.toLocaleDateString('vi-VN') + ')';
    } else if (period === 'week') {
      startDate.setDate(startDate.getDate() - 7);
      startDate.setHours(0, 0, 0, 0);
      periodTitle = '7 NGÀY QUA';
    } else if (period === 'month') {
      startDate.setDate(startDate.getDate() - 30);
      startDate.setHours(0, 0, 0, 0);
      periodTitle = '30 NGÀY GẦN NHẤT';
    }

    const orderList = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        total: orders.total,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        paymentMethod: orders.paymentMethod,
      })
      .from(orders)
      .where(gte(orders.placedAt, startDate));

    let totalRevenue = 0;
    let paidRevenue = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let cancelledCount = 0;
    const methodCounts: Record<string, number> = {};

    for (const o of orderList) {
      const amount = parseFloat(o.total) || 0;
      if (o.status === 'cancelled') {
        cancelledCount++;
      } else {
        totalRevenue += amount;
      }

      if (o.paymentStatus === 'paid') {
        paidRevenue += amount;
        paidCount++;
      } else if (o.status !== 'cancelled') {
        pendingCount++;
      }

      const pm = (o.paymentMethod || 'other').toUpperCase();
      methodCounts[pm] = (methodCounts[pm] || 0) + 1;
    }

    const totalOrders = orderList.length;
    const activeOrders = totalOrders - cancelledCount;
    const aov = activeOrders > 0 ? Math.round(totalRevenue / activeOrders) : 0;

    let paymentBreakdown = '';
    for (const [method, count] of Object.entries(methodCounts)) {
      paymentBreakdown += `   • <b>${method}:</b> ${count} đơn\n`;
    }

    const text = `
📊 <b>[ BÁO CÁO TÀI CHÍNH ${periodTitle} ]</b>
────────────────
💰 <b>Tổng doanh thu:</b> <b>${totalRevenue.toLocaleString('vi-VN')}₫</b>
💵 <b>Thực thu (Đã thanh toán):</b> <b>${paidRevenue.toLocaleString('vi-VN')}₫</b> (${paidCount} đơn)
⏳ <b>Chờ thu / COD:</b> ${(totalRevenue - paidRevenue).toLocaleString('vi-VN')}₫ (${pendingCount} đơn)
📈 <b>Giá trị đơn TB (AOV):</b> ${aov.toLocaleString('vi-VN')}₫
────────────────
📦 <b>Tổng số đơn:</b> <b>${totalOrders}</b> đơn
   • Đơn thành công / xử lý: ${activeOrders}
   • Đơn hủy: ${cancelledCount}
💳 <b>Cơ cấu thanh toán:</b>
${paymentBreakdown || '   • Chưa có dữ liệu\n'}────────────────
<i>Người xem: ${session.fullName} | ${formatVietnamTime()}</i>
    `.trim();

    const keyboard = {
      inline_keyboard: [
        [
          { text: '📅 Hôm Nay', callback_data: 'cmd_revenue_today' },
          { text: '🗓️ 7 Ngày Qua', callback_data: 'cmd_revenue_week' },
          { text: '📆 30 Ngày Qua', callback_data: 'cmd_revenue_month' },
        ],
        [{ text: '🔙 Quay Lại Menu Chính', callback_data: 'cmd_menu' }],
      ],
    };

    await sendTelegramResponse(chatId, text, keyboard);

    // GHI AUDIT LOG
    await logBotOperation(session, 'VIEW_FINANCIAL_REPORT', 'reports', period, {
      totalRevenue,
      totalOrders,
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleBaoCao:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi xảy ra khi truy vấn dữ liệu báo cáo.');
  }
}

/**
 * Duyệt Đơn Hàng 1-Click (Yêu cầu quyền: write:orders / manage_orders)
 */
async function handleOrderConfirm(chatId: number | string, orderNumber: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, `Duyệt đơn hàng #${orderNumber}`);
    return;
  }

  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'write:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'write:orders');
    return;
  }

  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);

    if (!order) {
      await sendTelegramResponse(
        chatId,
        `❌ Không tìm thấy đơn hàng <code>#${orderNumber}</code>.`
      );
      return;
    }

    if (order.status === 'confirmed' || order.status === 'processing') {
      await sendTelegramResponse(
        chatId,
        `ℹ️ Đơn hàng <code>#${orderNumber}</code> trước đó đã được xác nhận rồi.`
      );
      return;
    }

    await updateOrderStatus(orderNumber, 'confirmed');

    if (order.userId) {
      await createNotification(
        order.userId,
        'order',
        'Đơn hàng đã xác nhận',
        `Đơn hàng #${order.orderNumber} của bạn đã được xác nhận và đang xử lý.`,
        `/orders/${order.orderNumber}`
      );
    }

    const text = `
🎉 <b>DUYỆT ĐƠN HÀNG THÀNH CÔNG!</b>
────────────────
<b>Mã đơn hàng:</b> <code>#${orderNumber}</code>
<b>Trạng thái mới:</b> ✅ <b>ĐÃ XÁC NHẬN</b>
<b>Nhân viên duyệt:</b> <b>${session.fullName}</b> (<code>${session.username}</code>)
<b>Thời gian:</b> ${formatVietnamTime()}
────────────────
<i>Kho đã nhận được lệnh và có thể tiến hành đóng gói hàng. Thao tác đã được ghi vào Audit Logs trang Admin.</i>
    `.trim();

    await sendTelegramResponse(chatId, text, getEnterpriseMenuKeyboard(session));

    // GHI AUDIT LOG (Gắn trực tiếp numeric order.id để Admin Web hiển thị chính xác)
    await logBotOperation(session, 'CONFIRM_ORDER_TELEGRAM', 'orders', order.id, {
      oldStatus: order.status,
      newStatus: 'confirmed',
      status: 'confirmed',
      orderNumber: order.orderNumber,
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleOrderConfirm:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi duyệt đơn #${escapeHtml(orderNumber)}: ${escapeHtml((err as Error).message)}`
    );
  }
}

/**
 * Đóng gói đơn hàng: confirmed -> processing
 */
async function handleOrderPack(chatId: number | string, orderNumber: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, `Đóng gói đơn hàng #${orderNumber}`);
    return;
  }
  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'write:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'write:orders');
    return;
  }

  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);
    if (!order) {
      await sendTelegramResponse(
        chatId,
        `❌ Không tìm thấy đơn hàng <code>#${escapeHtml(orderNumber)}</code>.`
      );
      return;
    }

    await updateOrderStatus(orderNumber, 'processing');

    if (order.userId) {
      await createNotification(
        order.userId,
        'order',
        'Đơn hàng đang xử lý',
        `Đơn hàng #${order.orderNumber} của bạn đang được đóng gói chuẩn bị xuất kho.`,
        `/orders/${order.orderNumber}`
      );
    }

    await logBotOperation(session, 'PACK_ORDER_TELEGRAM', 'orders', order.id, {
      oldStatus: order.status,
      newStatus: 'processing',
      status: 'processing',
      orderNumber: order.orderNumber,
    });

    await sendTelegramResponse(
      chatId,
      `📦 <b>ĐÃ CHUYỂN SANG ĐÓNG GÓI!</b>\n────────────────\nĐơn hàng <code>#${escapeHtml(orderNumber)}</code> đã chuyển sang trạng thái <b>ĐANG ĐÓNG GÓI</b>.\nNhân viên thao tác: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '👁️ Xem Chi Tiết Đơn', callback_data: `view_order_${orderNumber}` }],
          [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
        ],
      }
    );
  } catch (err) {
    console.error('[Telegram Bot] Error in handleOrderPack:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi cập nhật đóng gói: ${escapeHtml((err as Error).message)}`
    );
  }
}

/**
 * Giao hàng đơn hàng: processing -> shipped
 */
async function handleOrderShip(chatId: number | string, orderNumber: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, `Xuất kho giao đơn #${orderNumber}`);
    return;
  }
  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'write:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'write:orders');
    return;
  }

  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);
    if (!order) {
      await sendTelegramResponse(
        chatId,
        `❌ Không tìm thấy đơn hàng <code>#${escapeHtml(orderNumber)}</code>.`
      );
      return;
    }

    await updateOrderStatus(orderNumber, 'shipped');

    if (order.userId) {
      await createNotification(
        order.userId,
        'order',
        'Đơn hàng đang giao',
        `Đơn hàng #${order.orderNumber} đang trên đường đến với bạn.`,
        `/orders/${order.orderNumber}`
      );
    }

    await logBotOperation(session, 'SHIP_ORDER_TELEGRAM', 'orders', order.id, {
      oldStatus: order.status,
      newStatus: 'shipped',
      status: 'shipped',
      orderNumber: order.orderNumber,
    });

    await sendTelegramResponse(
      chatId,
      `🚚 <b>ĐÃ XUẤT KHO GIAO HÀNG!</b>\n────────────────\nĐơn hàng <code>#${escapeHtml(orderNumber)}</code> đã chuyển sang trạng thái <b>ĐANG GIAO HÀNG</b>.\nNhân viên thao tác: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '👁️ Xem Chi Tiết Đơn', callback_data: `view_order_${orderNumber}` }],
          [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
        ],
      }
    );
  } catch (err) {
    console.error('[Telegram Bot] Error in handleOrderShip:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi cập nhật giao hàng: ${escapeHtml((err as Error).message)}`
    );
  }
}

/**
 * Hoàn tất giao hàng: shipped -> delivered (Tự động thu tiền COD & tích điểm)
 */
async function handleOrderDeliver(chatId: number | string, orderNumber: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, `Xác nhận giao thành công đơn #${orderNumber}`);
    return;
  }
  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'write:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'write:orders');
    return;
  }

  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);
    if (!order) {
      await sendTelegramResponse(
        chatId,
        `❌ Không tìm thấy đơn hàng <code>#${escapeHtml(orderNumber)}</code>.`
      );
      return;
    }

    await updateOrderStatus(orderNumber, 'delivered');

    if (order.userId) {
      await createNotification(
        order.userId,
        'order',
        'Giao hàng thành công',
        `Đơn hàng #${order.orderNumber} đã được giao thành công. Cảm ơn bạn!`,
        `/orders/${order.orderNumber}`
      );
    }

    await logBotOperation(session, 'DELIVER_ORDER_TELEGRAM', 'orders', order.id, {
      oldStatus: order.status,
      newStatus: 'delivered',
      status: 'delivered',
      paymentStatus: 'paid',
      orderNumber: order.orderNumber,
    });

    await sendTelegramResponse(
      chatId,
      `🎉 <b>GIAO HÀNG THÀNH CÔNG!</b>\n────────────────\nĐơn hàng <code>#${escapeHtml(orderNumber)}</code> đã chuyển sang <b>ĐÃ GIAO THÀNH CÔNG</b>.\nTrạng thái thanh toán: ✅ <b>ĐÃ THANH TOÁN</b>\nNhân viên xác nhận: <b>${escapeHtml(session.fullName)}</b>\n<i>(Hệ thống đã tự động ghi nhận thanh toán & tích điểm cho khách)</i>`,
      {
        inline_keyboard: [
          [{ text: '👁️ Xem Lại Đơn', callback_data: `view_order_${orderNumber}` }],
          [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
        ],
      }
    );
  } catch (err) {
    console.error('[Telegram Bot] Error in handleOrderDeliver:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi xác nhận giao hàng: ${escapeHtml((err as Error).message)}`
    );
  }
}

/**
 * Xác nhận 2 bước trước khi hủy đơn
 */
async function handleOrderCancelPrompt(chatId: number | string, orderNumber: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, `Hủy đơn hàng #${orderNumber}`);
    return;
  }
  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'write:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'write:orders');
    return;
  }

  const text = `
⚠️ <b>CẢNH BÁO: XÁC NHẬN HỦY ĐƠN HÀNG!</b>
────────────────
Bạn đang yêu cầu hủy đơn hàng <code>#${escapeHtml(orderNumber)}</code>.
Thao tác này sẽ:
• Hoàn lại số lượng tồn kho (Restock / Release reservation)
• Hoàn trả Voucher / Thẻ quà tặng (nếu có sử dụng)
• Gửi thông báo và Email thông báo hủy cho khách hàng
• Ghi nhận lịch sử thao tác vào Audit Logs

<i>Bạn có chắc chắn muốn hủy đơn hàng này không?</i>
  `.trim();

  await sendTelegramResponse(chatId, text, {
    inline_keyboard: [
      [{ text: '⚠️ Xác Nhận Hủy Đơn Ngay', callback_data: `cancel_order_${orderNumber}` }],
      [{ text: '🔙 Không Hủy, Quay Lại', callback_data: `view_order_${orderNumber}` }],
    ],
  });
}

/**
 * Thực hiện hủy đơn hàng
 */
async function handleOrderCancel(chatId: number | string, orderNumber: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, `Hủy đơn hàng #${orderNumber}`);
    return;
  }
  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'write:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'write:orders');
    return;
  }

  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);
    if (!order) {
      await sendTelegramResponse(
        chatId,
        `❌ Không tìm thấy đơn hàng <code>#${escapeHtml(orderNumber)}</code>.`
      );
      return;
    }

    if (order.status === 'cancelled') {
      await sendTelegramResponse(
        chatId,
        `ℹ️ Đơn hàng <code>#${escapeHtml(orderNumber)}</code> trước đó đã bị hủy rồi.`
      );
      return;
    }

    if (order.status === 'delivered') {
      await sendTelegramResponse(
        chatId,
        `❌ Đơn hàng đã giao thành công không thể hủy trực tiếp. Vui lòng tạo yêu cầu RMA / Hoàn tiền.`
      );
      return;
    }

    // 1. Hủy đơn qua cancelOrder (Admin force = true)
    await cancelOrder(orderNumber, true);

    // 2. Gửi Email thông báo cho khách hàng nếu có email
    let targetEmail: string | null = null;
    let recipientName = 'Quý khách';
    if (order.shippingAddressSnapshot) {
      try {
        const snap =
          typeof order.shippingAddressSnapshot === 'string'
            ? JSON.parse(order.shippingAddressSnapshot)
            : order.shippingAddressSnapshot;
        if (snap?.email) targetEmail = decrypt(snap.email);
        if (snap?.name) recipientName = snap.name;
      } catch {}
    }
    if (!targetEmail && order.email && order.email !== '***') {
      try {
        targetEmail = decrypt(order.email);
      } catch {}
    }
    if (targetEmail) {
      sendOrderCancelledEmail(targetEmail, recipientName, order.orderNumber).catch((e) =>
        console.error('[Telegram Bot] Send cancel email error:', e)
      );
    }

    // 3. Bắn Push Notification chuông
    if (order.userId) {
      await createNotification(
        order.userId,
        'order',
        'Đơn hàng đã hủy',
        `Đơn hàng #${order.orderNumber} của bạn đã bị hủy.`,
        `/orders/${order.orderNumber}`
      );
    }

    // 4. Ghi Audit Log Admin
    await logBotOperation(session, 'CANCEL_ORDER_TELEGRAM', 'orders', order.id, {
      oldStatus: order.status,
      newStatus: 'cancelled',
      status: 'cancelled',
      orderNumber: order.orderNumber,
    });

    await sendTelegramResponse(
      chatId,
      `❌ <b>ĐÃ HỦY ĐƠN HÀNG THÀNH CÔNG!</b>\n────────────────\nĐơn hàng <code>#${escapeHtml(orderNumber)}</code> đã được hủy thành công.\n• Tồn kho & voucher đã được hoàn lại.\n• Khách hàng đã được gửi thông báo.\n• Thao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '👁️ Xem Chi Tiết Đơn', callback_data: `view_order_${orderNumber}` }],
          [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
        ],
      }
    );
  } catch (err) {
    console.error('[Telegram Bot] Error in handleOrderCancel:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi hủy đơn hàng: ${escapeHtml((err as Error).message)}`
    );
  }
}

/**
 * Xác Nhận Thanh Toán 1-Click (Yêu cầu quyền: write:orders / manage_orders)
 */
async function handlePaymentConfirm(chatId: number | string, orderNumber: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, `Xác nhận thanh toán đơn #${orderNumber}`);
    return;
  }

  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'write:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'write:orders');
    return;
  }

  try {
    const [order] = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        userId: orders.userId,
        paymentStatus: orders.paymentStatus,
        status: orders.status,
      })
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);

    if (!order) {
      await sendTelegramResponse(
        chatId,
        `❌ Không tìm thấy đơn hàng <code>#${escapeHtml(orderNumber)}</code>.`
      );
      return;
    }

    if (order.paymentStatus === 'paid') {
      await sendTelegramResponse(
        chatId,
        `ℹ️ Đơn hàng <code>#${escapeHtml(orderNumber)}</code> trước đó đã được xác nhận thanh toán rồi.`
      );
      return;
    }

    await db
      .update(orders)
      .set({
        paymentStatus: 'paid',
        paymentConfirmedAt: new Date(),
        status: order.status === 'pending_payment_confirmation' ? 'confirmed' : order.status,
      })
      .where(eq(orders.id, order.id));

    if (order.userId) {
      await createNotification(
        order.userId,
        'order',
        'Thanh toán thành công',
        `Đơn hàng #${order.orderNumber} đã được xác nhận thanh toán thành công.`,
        `/orders/${order.orderNumber}`
      );
    }

    const text = `
💳 <b>XÁC NHẬN THANH TOÁN THÀNH CÔNG!</b>
────────────────
<b>Mã đơn hàng:</b> <code>#${escapeHtml(orderNumber)}</code>
<b>Trạng thái thanh toán:</b> ✅ <b>ĐÃ THANH TOÁN</b>
<b>Nhân viên duyệt:</b> <b>${escapeHtml(session.fullName)}</b> (<code>${escapeHtml(session.username)}</code>)
<b>Thời gian:</b> ${formatVietnamTime()}
────────────────
<i>Hệ thống đã cập nhật doanh thu. Thao tác đã được ghi nhận vào Audit Logs.</i>
    `.trim();

    await sendTelegramResponse(chatId, text, getEnterpriseMenuKeyboard(session));

    await logBotOperation(session, 'CONFIRM_PAYMENT_TELEGRAM', 'orders', order.id, {
      previousPaymentStatus: order.paymentStatus,
      newPaymentStatus: 'paid',
      orderNumber: order.orderNumber,
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handlePaymentConfirm:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi xác nhận thanh toán đơn #${escapeHtml(orderNumber)}: ${escapeHtml((err as Error).message)}`
    );
  }
}

/**
 * Xem Đơn Chờ Xử Lý (Yêu cầu: read:orders / manage_orders)
 */
async function handleOrdersPending(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem danh sách đơn chờ xử lý');
    return;
  }

  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'read:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:orders');
    return;
  }

  try {
    const pendingOrders = await db
      .select({
        orderNumber: orders.orderNumber,
        total: orders.total,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        paymentMethod: orders.paymentMethod,
        phone: orders.phone,
        shippingAddressSnapshot: orders.shippingAddressSnapshot,
        placedAt: orders.placedAt,
      })
      .from(orders)
      .where(or(eq(orders.status, 'pending'), eq(orders.status, 'pending_payment_confirmation')))
      .orderBy(desc(orders.placedAt))
      .limit(5);

    if (pendingOrders.length === 0) {
      await sendTelegramResponse(
        chatId,
        '✅ <b>Không có đơn chờ!</b>\nHiện tại toàn bộ đơn hàng đều đã được xử lý hoặc giao đi.',
        getEnterpriseMenuKeyboard(session)
      );
      return;
    }

    let listText = '';
    const confirmButtons: any[] = [];

    pendingOrders.forEach((o, index) => {
      let phoneDec = o.phone;
      if (o.shippingAddressSnapshot) {
        try {
          const snap =
            typeof o.shippingAddressSnapshot === 'string'
              ? JSON.parse(o.shippingAddressSnapshot)
              : o.shippingAddressSnapshot;
          if (snap?.phone) phoneDec = decrypt(snap.phone);
        } catch {}
      }
      if (!phoneDec || phoneDec === '***') phoneDec = 'Chưa có';

      const totalFormatted = (parseFloat(o.total) || 0).toLocaleString('vi-VN');
      listText += `${index + 1}. <code>#${escapeHtml(o.orderNumber)}</code> - <b>${totalFormatted}₫</b> (SĐT: <code>${escapeHtml(phoneDec)}</code>)\n`;
      const actionRow: any[] = [
        { text: `✅ Duyệt #${o.orderNumber}`, callback_data: `confirm_${o.orderNumber}` },
        { text: `👁️ Chi Tiết`, callback_data: `view_order_${o.orderNumber}` },
      ];
      const isCOD = (o.paymentMethod || '').toLowerCase() === 'cod';
      if (!isCOD && (o.status === 'pending_payment_confirmation' || o.paymentStatus !== 'paid')) {
        actionRow.unshift({ text: `💳 TT`, callback_data: `pay_order_${o.orderNumber}` });
      }
      confirmButtons.push(actionRow);
    });

    confirmButtons.push([{ text: '🔙 Quay Lại Menu Chính', callback_data: 'cmd_menu' }]);

    const text = `
⏳ <b>[ DANH SÁCH ĐƠN CHỜ DUYỆT / ĐÓNG GÓI ]</b>
────────────────
${listText}────────────────
<i>👉 Chạm trực tiếp vào các nút bên dưới để Duyệt hoặc Xem chi tiết đơn:</i>
    `.trim();

    await sendTelegramResponse(chatId, text, { inline_keyboard: confirmButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleOrdersPending:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi tra cứu đơn chờ.');
  }
}

/**
 * Xem 5 Đơn Mới (Yêu cầu: read:orders)
 */
async function handleDonMoi(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem danh sách đơn hàng mới');
    return;
  }

  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'read:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:orders');
    return;
  }

  try {
    const recentOrders = await db
      .select({
        orderNumber: orders.orderNumber,
        total: orders.total,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        placedAt: orders.placedAt,
      })
      .from(orders)
      .orderBy(desc(orders.placedAt))
      .limit(5);

    if (recentOrders.length === 0) {
      await sendTelegramResponse(
        chatId,
        'Chưa có đơn hàng nào trong hệ thống.',
        getEnterpriseMenuKeyboard(session)
      );
      return;
    }

    const statusMap: Record<string, string> = {
      pending: '⏳ Chờ xử lý',
      pending_payment_confirmation: '⏳ Chờ xác nhận TT',
      payment_received: '💳 Đã nhận tiền',
      confirmed: '✅ Đã xác nhận',
      processing: '📦 Đang đóng gói',
      shipped: '🚚 Đang giao hàng',
      delivered: '🎉 Đã giao thành công',
      cancelled: '❌ Đã hủy',
      refunded: '↩️ Đã hoàn tiền',
    };

    let listText = '';
    const orderQuickButtons: any[] = [];

    recentOrders.forEach((o, index) => {
      const st = statusMap[o.status || ''] || o.status;
      const totalFormatted = (parseFloat(o.total) || 0).toLocaleString('vi-VN');
      const timeStr = formatVietnamTime(o.placedAt);
      listText += `${index + 1}. <code>#${escapeHtml(o.orderNumber)}</code> - <b>${totalFormatted}₫</b>\n   • ${st} (${o.paymentStatus === 'paid' ? 'Đã TT' : 'Chưa TT'}) [${timeStr}]\n`;

      const rowButtons: any[] = [
        { text: `👁️ Chi Tiết #${o.orderNumber}`, callback_data: `view_order_${o.orderNumber}` },
      ];
      if (o.status === 'pending' || o.status === 'pending_payment_confirmation') {
        rowButtons.push({ text: `✅ Duyệt`, callback_data: `confirm_${o.orderNumber}` });
      }
      orderQuickButtons.push(rowButtons);
    });

    const text = `
🆕 <b>[ 5 ĐƠN HÀNG MỚI NHẤT ]</b>
────────────────
${listText}────────────────
<i>👉 Chạm vào nút bên dưới để xem hóa đơn & sản phẩm chi tiết:</i>
    `.trim();

    orderQuickButtons.push([
      { text: '⏳ Xem Đơn Chờ Duyệt', callback_data: 'cmd_orders_pending' },
      { text: '🔄 Yêu Cầu Đổi Trả RMA', callback_data: 'cmd_rma' },
    ]);
    orderQuickButtons.push([{ text: '🔙 Quay Lại Menu Chính', callback_data: 'cmd_menu' }]);

    await sendTelegramResponse(chatId, text, { inline_keyboard: orderQuickButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleDonMoi:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi tra cứu đơn hàng mới.');
  }
}

/**
 * Kiểm tra tồn kho thấp (Yêu cầu: read:inventory / manage_inventory)
 */
async function handleKho(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Kiểm tra tình hình tồn kho');
    return;
  }

  if (
    !hasStaffPermission(session, [
      'manage_inventory',
      'manage:inventory',
      'read:inventory',
      'view_products',
      'all',
    ])
  ) {
    await promptPermissionDenied(chatId, session, 'read:inventory');
    return;
  }

  try {
    const lowStockItems = await db
      .select({
        inventoryId: inventory.id,
        productName: products.name,
        sku: productVariants.sku,
        size: productVariants.size,
        quantity: inventory.quantity,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.productVariantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(sql`${inventory.quantity} < 10`)
      .orderBy(inventory.quantity)
      .limit(6);

    if (lowStockItems.length === 0) {
      await sendTelegramResponse(
        chatId,
        '✅ <b>Tình hình kho rất tốt!</b>\nKhông có sản phẩm nào có số lượng tồn dưới 10 đôi.',
        getEnterpriseMenuKeyboard(session)
      );
      return;
    }

    let listText = '';
    const canAdjust = hasStaffPermission(session, [
      'manage_inventory',
      'manage:inventory',
      'write:inventory',
      'all',
    ]);
    const quickAdjustRows: any[] = [];

    lowStockItems.forEach((item, index) => {
      const variantInfo = item.size ? `Size ${escapeHtml(item.size)}` : '';
      listText += `${index + 1}. <b>${escapeHtml(item.productName)}</b>\n   • Phân loại: ${variantInfo} (SKU: <code>${escapeHtml(item.sku)}</code>)\n   • Tồn kho: <b>⚠️ ${item.quantity} đôi</b>\n`;
      if (canAdjust && index < 3) {
        const skuLabel = (item.sku || 'SKU').slice(0, 10);
        quickAdjustRows.push([
          { text: `➕ +10 ${skuLabel}`, callback_data: `adj_stock_${item.inventoryId}_10` },
          { text: `➕ +5 ${skuLabel}`, callback_data: `adj_stock_${item.inventoryId}_5` },
        ]);
      }
    });

    const text = `
📦 <b>[ CẢNH BÁO TỒN KHO THẤP (&lt; 10 ĐÔI) ]</b>
────────────────
${listText}────────────────
<i>👉 Bấm nút bên dưới để bù kho tức thì (+5 / +10) hoặc lên đơn nhập PO.</i>
    `.trim();

    const keyboard = {
      inline_keyboard: [
        ...quickAdjustRows,
        [
          { text: '🏭 Đơn Nhập PO', callback_data: 'cmd_po' },
          { text: '📁 Danh Mục SP', callback_data: 'cmd_categories' },
        ],
        [
          { text: '🔙 Menu Kho Hàng', callback_data: 'cmd_inventory_hub' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    };

    await sendTelegramResponse(chatId, text, keyboard);
  } catch (err) {
    console.error('[Telegram Bot] Error in handleKho:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi kiểm tra tồn kho.');
  }
}

async function handleRMA(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem danh sách yêu cầu Đổi trả / Hoàn tiền');
    return;
  }

  if (
    !hasStaffPermission(session, [
      'manage_orders',
      'manage:orders',
      'read:returns',
      'read:refunds',
      'all',
    ])
  ) {
    await promptPermissionDenied(chatId, session, 'read:returns');
    return;
  }

  try {
    const rmaList = await db
      .select({
        id: refundRequests.id,
        amount: refundRequests.amount,
        status: refundRequests.status,
        reason: refundRequests.reason,
        createdAt: refundRequests.createdAt,
        orderNumber: orders.orderNumber,
      })
      .from(refundRequests)
      .leftJoin(orders, eq(refundRequests.orderId, orders.id))
      .orderBy(desc(refundRequests.createdAt))
      .limit(5);

    if (rmaList.length === 0) {
      await sendTelegramResponse(
        chatId,
        '✅ <b>Không có yêu cầu đổi trả / hoàn tiền!</b>\nHiện tại không có yêu cầu nào từ khách hàng.',
        getEnterpriseMenuKeyboard(session)
      );
      return;
    }

    const statusMap: Record<string, string> = {
      pending: '⏳ Chờ duyệt',
      approved: '✅ Đã duyệt',
      rejected: '❌ Từ chối',
      completed: '🎉 Đã hoàn tất',
    };

    let listText = '';
    const rmaButtons: any[] = [];

    rmaList.forEach((r, idx) => {
      const st = statusMap[r.status || 'pending'] || r.status;
      const d = r.createdAt ? new Date(r.createdAt).toLocaleDateString('vi-VN') : '';
      const amountStr = (parseFloat(r.amount) || 0).toLocaleString('vi-VN');
      listText += `${idx + 1}. Đơn: <code>#${escapeHtml(r.orderNumber || r.id)}</code> - <b>${amountStr}₫</b>\n   • Trạng thái: <b>${st}</b> (${d})\n   • Lý do: <i>${escapeHtml((r.reason || '').slice(0, 50))}...</i>\n`;

      if (r.status === 'pending') {
        rmaButtons.push([
          { text: `✅ Duyệt Hoàn Tiền #${r.id}`, callback_data: `approve_rma_${r.id}` },
          { text: `❌ Từ Chối #${r.id}`, callback_data: `reject_rma_${r.id}` },
        ]);
      } else if (r.orderNumber) {
        rmaButtons.push([
          { text: `👁️ Xem Đơn #${r.orderNumber}`, callback_data: `view_order_${r.orderNumber}` },
        ]);
      }
    });

    const text = `
🔄 <b>[ DANH SÁCH YÊU CẦU ĐỔI TRẢ &amp; HOÀN TIỀN ]</b>
────────────────
${listText}────────────────
<i>👉 Quản trị viên có thể bấm Duyệt Hoàn Tiền hoặc Từ Chối trực tiếp bên dưới.</i>
    `.trim();

    rmaButtons.push([
      { text: '🔙 Hub Đơn Hàng', callback_data: 'cmd_orders_hub' },
      { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
    ]);

    await sendTelegramResponse(chatId, text, { inline_keyboard: rmaButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleRMA:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi tra cứu dữ liệu đổi trả.');
  }
}

async function handlePurchaseOrders(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem đơn nhập hàng PO');
    return;
  }

  if (
    !hasStaffPermission(session, ['manage_inventory', 'manage:inventory', 'read:suppliers', 'all'])
  ) {
    await promptPermissionDenied(chatId, session, 'read:suppliers');
    return;
  }

  try {
    const poList = await db
      .select({
        id: purchaseOrders.id,
        poNumber: purchaseOrders.poNumber,
        status: purchaseOrders.status,
        totalAmount: purchaseOrders.totalAmount,
        expectedDelivery: purchaseOrders.expectedDelivery,
        createdAt: purchaseOrders.createdAt,
      })
      .from(purchaseOrders)
      .where(isNull(purchaseOrders.deletedAt))
      .orderBy(desc(purchaseOrders.createdAt))
      .limit(5);

    if (poList.length === 0) {
      await sendTelegramResponse(
        chatId,
        '📦 <b>Chưa có đơn nhập hàng (PO) nào gần đây.</b>',
        getEnterpriseMenuKeyboard(session)
      );
      return;
    }

    let listText = '';
    const poButtons: any[] = [];
    poList.forEach((po, idx) => {
      const total = Number(po.totalAmount || 0).toLocaleString('vi-VN');
      const expected = po.expectedDelivery
        ? new Date(po.expectedDelivery).toLocaleDateString('vi-VN')
        : 'Chưa định';
      listText += `${idx + 1}. <code>#${escapeHtml(po.poNumber)}</code> - <b>${total}₫</b>\n   • Trạng thái: <b>${escapeHtml(po.status.toUpperCase())}</b>\n   • Dự kiến giao: ${expected}\n`;
      if (po.status === 'draft' || po.status === 'sent' || po.status === 'shipping') {
        const row = [
          { text: `📥 Duyệt Nhập Kho PO #${po.id}`, callback_data: `approve_po_${po.id}` },
        ];
        if (po.status === 'draft' || po.status === 'sent') {
          row.push({ text: `❌ Hủy PO #${po.id}`, callback_data: `cancel_po_${po.id}` });
        }
        poButtons.push(row);
      }
    });

    const text = `
🏭 <b>[ 5 ĐƠN NHẬP HÀNG (PO) MỚI NHẤT ]</b>
────────────────
${listText}────────────────
<i>👉 Quản trị viên có thể bấm Duyệt Nhập Kho trực tiếp để tự động cộng tồn kho.</i>
    `.trim();

    poButtons.push([
      { text: '🔙 Hub Kho Hàng', callback_data: 'cmd_inventory_hub' },
      { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
    ]);

    await sendTelegramResponse(chatId, text, { inline_keyboard: poButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handlePurchaseOrders:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi tra cứu đơn nhập hàng.');
  }
}

async function handleReviews(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem đánh giá của khách hàng');
    return;
  }

  if (!hasStaffPermission(session, ['manage_products', 'read:reviews', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:reviews');
    return;
  }

  try {
    const recentReviews = await db
      .select({
        id: productReviews.id,
        productId: productReviews.productId,
        authorName: productReviews.authorName,
        userFullName: users.fullName,
        rating: productReviews.rating,
        title: productReviews.title,
        comment: productReviews.comment,
        createdAt: productReviews.createdAt,
      })
      .from(productReviews)
      .leftJoin(users, eq(productReviews.userId, users.id))
      .where(isNull(productReviews.deletedAt))
      .orderBy(desc(productReviews.createdAt))
      .limit(4);

    if (recentReviews.length === 0) {
      await sendTelegramResponse(
        chatId,
        'Chưa có đánh giá nào từ khách hàng.',
        getEnterpriseMenuKeyboard(session)
      );
      return;
    }

    let listText = '';
    const reviewButtons: any[] = [];
    recentReviews.forEach((r, idx) => {
      const stars = '⭐'.repeat(Math.max(1, Math.min(5, r.rating)));
      const isLow = r.rating <= 3 ? ' ⚠️ [CẦN CSKH HỖ TRỢ]' : '';
      const author = r.authorName || r.userFullName || 'Khách ẩn danh';
      const commentSnippet = escapeHtml((r.comment || r.title || '').slice(0, 60));
      listText += `${idx + 1}. <b>${escapeHtml(author)}</b> - ${stars}${isLow}\n   • <i>"${commentSnippet}..."</i>\n`;
      reviewButtons.push([
        { text: `👁️‍🗨️ Ẩn Review #${r.id} (${stars})`, callback_data: `hide_review_${r.id}` },
      ]);
    });

    const text = `
⭐ <b>[ 4 ĐÁNH GIÁ MỚI NHẤT TỪ KHÁCH HÀNG ]</b>
────────────────
${listText}────────────────
<i>👉 Chạm vào nút bên dưới để ẩn / xóa ngay đánh giá vi phạm hoặc tiêu cực.</i>
    `.trim();

    reviewButtons.push([
      { text: '🔙 Hub Khách Hàng', callback_data: 'cmd_crm_hub' },
      { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
    ]);

    await sendTelegramResponse(chatId, text, { inline_keyboard: reviewButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleReviews:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi tra cứu đánh giá.');
  }
}

async function handleSystemHealth(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Kiểm tra thông số hệ thống');
    return;
  }

  if (!hasStaffPermission(session, ['read:settings', 'read:audit_logs', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:settings');
    return;
  }

  try {
    const memory = process.memoryUsage();
    const heapUsedMb = Math.round(memory.heapUsed / 1024 / 1024);
    const heapTotalMb = Math.round(memory.heapTotal / 1024 / 1024);
    const rssMb = Math.round(memory.rss / 1024 / 1024);
    const uptimeMinutes = Math.floor(process.uptime() / 60);

    let dbStatus = '🟢 Kết nối ổn định';
    try {
      await db.execute(sql`SELECT 1`);
    } catch {
      dbStatus = '🔴 Mất kết nối CSDL';
    }

    const text = `
⚡ <b>[ THÔNG SỐ SỨC KHỎE MÁY CHỦ ]</b>
────────────────
🖥️ <b>Môi trường:</b> Node.js ${process.version} (${process.platform})
⏱️ <b>Thời gian hoạt động:</b> ${uptimeMinutes} phút
🗄️ <b>Cơ sở dữ liệu MySQL:</b> ${dbStatus}
🧠 <b>Bộ nhớ RAM:</b>
   • RSS: <b>${rssMb} MB</b>
   • Heap: <b>${heapUsedMb} / ${heapTotalMb} MB</b>
🌐 <b>Thời gian hệ thống:</b> ${new Date().toLocaleString('vi-VN')}
────────────────
<i>Hệ thống TOAN STORE đang vận hành bình thường.</i>
    `.trim();

    const keyboard = {
      inline_keyboard: [
        [
          { text: '📋 Xem Audit Logs', callback_data: 'cmd_audit' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    };

    await sendTelegramResponse(chatId, text, keyboard);
  } catch (err) {
    console.error('[Telegram Bot] Error in handleSystemHealth:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi kiểm tra thông số hệ thống.');
  }
}

/**
 * Top khách VIP (Yêu cầu: read:users)
 */
async function handleUsersTop(chatId: number | string, limitCount: number = 5) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem danh sách khách hàng VIP');
    return;
  }

  if (!hasStaffPermission(session, ['manage_users', 'read:users', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:users');
    return;
  }

  try {
    const limitNum = Math.min(Math.max(Number(limitCount) || 5, 1), 20);
    const sumSpent = sql<number>`SUM(CAST(${orders.total} AS DECIMAL(15,2)))`;
    const topUsers = await db
      .select({
        userId: orders.userId,
        totalSpent: sumSpent,
        orderCount: sql<number>`COUNT(${orders.id})`,
        latestOrderId: sql<number>`MAX(${orders.id})`,
      })
      .from(orders)
      .where(
        or(
          eq(orders.status, 'confirmed'),
          eq(orders.status, 'delivered'),
          eq(orders.paymentStatus, 'paid')
        )
      )
      .groupBy(orders.userId)
      .orderBy(desc(sumSpent))
      .limit(limitNum);

    if (topUsers.length === 0) {
      await sendTelegramResponse(
        chatId,
        'Chưa có đủ dữ liệu đơn hàng để thống kê khách VIP.',
        getEnterpriseMenuKeyboard(session)
      );
      return;
    }

    const tierMapVi: Record<string, string> = {
      bronze: 'Đồng',
      silver: 'Bạc',
      gold: 'Vàng',
      platinum: 'Bạch Kim',
      diamond: 'Kim Cương',
    };

    let listText = '';
    const vipButtons: any[] = [];

    for (let index = 0; index < topUsers.length; index++) {
      const u = topUsers[index];
      let fullName = '';
      let phoneDec = '';
      let emailDec = '';
      let tier = 'bronze';

      if (u.userId) {
        const [userData] = await db
          .select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            fullName: users.fullName,
            phone: users.phone,
            phoneEncrypted: users.phoneEncrypted,
            email: users.email,
            emailEncrypted: users.emailEncrypted,
            membershipTier: users.membershipTier,
            isBanned: users.isBanned,
          })
          .from(users)
          .where(eq(users.id, u.userId))
          .limit(1);

        if (userData) {
          tier = userData.membershipTier || 'bronze';
          fullName =
            [userData.firstName, userData.lastName].filter(Boolean).join(' ') ||
            userData.fullName ||
            '';
          if (userData.phoneEncrypted) phoneDec = decrypt(userData.phoneEncrypted);
          if (!phoneDec && userData.phone && userData.phone !== '***')
            phoneDec = decrypt(userData.phone);
          if (userData.emailEncrypted) emailDec = decrypt(userData.emailEncrypted);
          if (!emailDec && userData.email && userData.email !== '***')
            emailDec = decrypt(userData.email);
        }
      }

      if ((!fullName || !phoneDec || !emailDec) && u.latestOrderId) {
        const [latestOrder] = await db
          .select({
            shippingAddressSnapshot: orders.shippingAddressSnapshot,
            email: orders.email,
            phone: orders.phone,
          })
          .from(orders)
          .where(eq(orders.id, u.latestOrderId))
          .limit(1);

        if (latestOrder?.shippingAddressSnapshot) {
          try {
            const snap =
              typeof latestOrder.shippingAddressSnapshot === 'string'
                ? JSON.parse(latestOrder.shippingAddressSnapshot)
                : latestOrder.shippingAddressSnapshot;
            if (!fullName && snap?.name) fullName = snap.name;
            if (!phoneDec && snap?.phone) phoneDec = decrypt(snap.phone);
            if (!emailDec && snap?.email) emailDec = decrypt(snap.email);
          } catch {}
        }
        if (!emailDec && latestOrder?.email && latestOrder.email !== '***')
          emailDec = decrypt(latestOrder.email);
        if (!phoneDec && latestOrder?.phone && latestOrder.phone !== '***')
          phoneDec = decrypt(latestOrder.phone);
      }

      if (!fullName) fullName = u.userId ? `Khách hàng #${u.userId}` : 'Khách vãng lai';
      if (!phoneDec || phoneDec === '***') phoneDec = 'Chưa cập nhật';
      if (!emailDec || emailDec === '***') emailDec = 'Chưa cập nhật';

      const tierText = tierMapVi[tier.toLowerCase()] || tier.toUpperCase();
      const spentFormatted = Number(u.totalSpent || 0).toLocaleString('vi-VN');

      listText +=
        `${index + 1}. <b>${escapeHtml(fullName)}</b> (Hạng: <b>${escapeHtml(tierText)}</b>)\n` +
        `   • SĐT: <code>${escapeHtml(phoneDec)}</code> | Email: <code>${escapeHtml(emailDec)}</code>\n` +
        `   • Tổng chi tiêu: <b>${spentFormatted}₫</b> (${u.orderCount} đơn)\n`;

      if (u.userId) {
        vipButtons.push([
          {
            text: `👤 Chi Tiết #${u.userId} (${fullName.slice(0, 14)})`,
            callback_data: `view_user_${u.userId}`,
          },
          { text: `🛒 Đơn Hàng`, callback_data: `user_orders_${u.userId}` },
        ]);
      }
    }

    vipButtons.push([{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }]);

    const text = `
👥 <b>[ TOP ${topUsers.length} KHÁCH HÀNG VIP CHI TIÊU CAO NHẤT ]</b>
────────────────
${listText}────────────────
<i>👉 Bấm vào các nút bên dưới để tra cứu hồ sơ hoặc lịch sử đơn hàng của khách.
💡 Gõ <code>/vip 10</code> hoặc <code>/user top 10</code> để xem danh sách nhiều hơn (tối đa 20 khách).</i>
    `.trim();

    await sendTelegramResponse(chatId, text, { inline_keyboard: vipButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleUsersTop:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi thống kê khách hàng VIP.');
  }
}

/**
 * Top sản phẩm bán chạy (Yêu cầu: view_products)
 */
async function handleProductsTop(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem thống kê sản phẩm bán chạy');
    return;
  }

  if (!hasStaffPermission(session, ['view_products', 'manage_products', 'all'])) {
    await promptPermissionDenied(chatId, session, 'view_products');
    return;
  }

  try {
    const sumQty = sql<number>`SUM(${orderItems.quantity})`;
    const sumSales = sql<number>`SUM(CAST(${orderItems.totalPrice} AS DECIMAL(15,2)))`;
    const topProducts = await db
      .select({
        productId: products.id,
        productName: products.name,
        totalQuantity: sumQty,
        totalSales: sumSales,
      })
      .from(orderItems)
      .innerJoin(productVariants, eq(orderItems.productVariantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .groupBy(products.id, products.name)
      .orderBy(desc(sumQty))
      .limit(5);

    if (topProducts.length === 0) {
      await sendTelegramResponse(
        chatId,
        'Chưa có dữ liệu bán hàng để thống kê sản phẩm.',
        getEnterpriseMenuKeyboard(session)
      );
      return;
    }

    let listText = '';
    topProducts.forEach((p, index) => {
      const salesFormatted = Number(p.totalSales || 0).toLocaleString('vi-VN');
      listText += `${index + 1}. <b>${escapeHtml(p.productName)}</b>\n   • Đã bán: <b>${p.totalQuantity} đôi</b> (${salesFormatted}₫)\n`;
    });

    const text = `
🔥 <b>[ TOP 5 SẢN PHẨM BÁN CHẠY NHẤT ]</b>
────────────────
${listText}────────────────
<i>👉 Gõ /product &lt;Tên&gt; để kiểm tra chi tiết tồn kho mẫu giày.</i>
    `.trim();

    await sendTelegramResponse(chatId, text, getEnterpriseMenuKeyboard(session));
  } catch (err) {
    console.error('[Telegram Bot] Error in handleProductsTop:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi thống kê sản phẩm bán chạy.');
  }
}

/**
 * Danh sách Voucher (Yêu cầu: read:vouchers)
 */
async function handleVouchers(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem danh sách mã khuyến mãi');
    return;
  }

  if (!hasStaffPermission(session, ['manage_products', 'read:vouchers', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:vouchers');
    return;
  }

  try {
    const voucherList = await db
      .select({
        id: vouchers.id,
        code: vouchers.code,
        value: vouchers.value,
        discountType: vouchers.discountType,
        description: vouchers.description,
        usageLimit: vouchers.usageLimit,
        status: vouchers.status,
        validUntil: vouchers.validUntil,
      })
      .from(vouchers)
      .where(isNull(vouchers.deletedAt))
      .orderBy(desc(vouchers.createdAt))
      .limit(6);

    const quickCreateButtons = [
      [
        { text: '➕ Tạo Mã NIKE10 (Giảm 10%)', callback_data: 'create_vc_nike10' },
        { text: '➕ Tạo Mã NIKE20 (Giảm 20%)', callback_data: 'create_vc_nike20' },
      ],
      [
        { text: '➕ Tạo Mã GIAM50K (50.000₫)', callback_data: 'create_vc_giam50k' },
        { text: '➕ Tạo Mã GIAM100K (100.000₫)', callback_data: 'create_vc_giam100k' },
      ],
    ];

    if (voucherList.length === 0) {
      const emptyText = `
🎟️ <b>[ QUẢN LÝ MÃ GIẢM GIÁ (VOUCHER) ]</b>
────────────────
Hiện chưa có mã giảm giá nào trong hệ thống.

👉 <b>Bạn có thể tạo mã mới ngay:</b>
• Bấm một trong các nút tạo nhanh bên dưới.
• Hoặc gõ lệnh: <code>/voucher create &lt;MÃ&gt; &lt;GIÁ_TRỊ&gt; [percent|fixed]</code>
<i>Ví dụ: <code>/voucher create NIKE20 20 percent</code></i>
      `.trim();

      await sendTelegramResponse(chatId, emptyText, {
        inline_keyboard: [
          ...quickCreateButtons,
          [
            { text: '🔙 Hub Marketing', callback_data: 'cmd_marketing_hub' },
            { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
          ],
        ],
      });
      return;
    }

    let listText = '';
    const voucherButtons: any[] = [];
    voucherList.forEach((v, index) => {
      const discountStr =
        v.discountType === 'percent'
          ? `${v.value}%`
          : `${Number(v.value).toLocaleString('vi-VN')}₫`;
      const expStr = v.validUntil
        ? new Date(v.validUntil).toLocaleDateString('vi-VN')
        : 'Không hạn';
      const statusIcon = v.status === 'active' ? '🟢 Đang bật' : '🔴 Đã tắt';
      listText += `${index + 1}. Mã: <code>${escapeHtml(v.code)}</code> - Giảm ${discountStr} (${statusIcon})\n   • Hạn: ${expStr}\n`;
      voucherButtons.push([
        {
          text: `${v.status === 'active' ? '🔴 Tắt Mã' : '🟢 Bật Mã'} ${v.code}`,
          callback_data: `toggle_voucher_${v.id}`,
        },
      ]);
    });

    const text = `
🎟️ <b>[ QUẢN LÝ MÃ GIẢM GIÁ (VOUCHER) ]</b>
────────────────
${listText}────────────────
💡 <i>Cú pháp nhanh:</i>
• <code>/voucher create &lt;MÃ&gt; &lt;GIÁ_TRỊ&gt; [percent|fixed]</code> — Tạo mã mới
• <code>/voucher check &lt;MÃ&gt;</code> — Tra cứu chi tiết mã
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        ...quickCreateButtons,
        ...voucherButtons.slice(0, 4),
        [
          { text: '🔙 Hub Marketing', callback_data: 'cmd_marketing_hub' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleVouchers:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi tra cứu mã giảm giá.');
  }
}

/**
 * Tạo mã giảm giá mới từ Telegram (/voucher create <mã> <giá_trị> [percent|fixed])
 */
async function handleVoucherCreate(chatId: number | string, rawArgs: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Tạo mã voucher');
    return;
  }
  if (!hasStaffPermission(session, ['manage_products', 'write:vouchers', 'all'])) {
    await promptPermissionDenied(chatId, session, 'write:vouchers');
    return;
  }

  const trimmed = rawArgs.trim();
  if (!trimmed || trimmed === 'create') {
    const text = `
🎟️ <b>[ TẠO MÃ GIẢM GIÁ (VOUCHER) ]</b>
────────────────
💡 <b>Cú pháp tạo mã bằng lệnh:</b>
<code>/voucher create &lt;MÃ_GIẢM_GIÁ&gt; &lt;GIÁ_TRỊ&gt; [percent|fixed] [HẠN_NGÀY]</code>

<i>Ví dụ mẫu:</i>
• <code>/voucher create NIKE20 20 percent</code> (Giảm 20%)
• <code>/voucher create GIAM50K 50000 fixed</code> (Giảm 50.000₫)
• <code>/voucher create CHAOHE10 10 percent 30</code> (Giảm 10%, hạn 30 ngày)
────────────────
👉 <b>Hoặc bấm chọn ngay mẫu tạo nhanh bên dưới:</b>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [
          { text: '➕ Tạo Mã NIKE10 (Giảm 10%)', callback_data: 'create_vc_nike10' },
          { text: '➕ Tạo Mã NIKE20 (Giảm 20%)', callback_data: 'create_vc_nike20' },
        ],
        [
          { text: '➕ Tạo Mã GIAM50K (50.000₫)', callback_data: 'create_vc_giam50k' },
          { text: '➕ Tạo Mã GIAM100K (100.000₫)', callback_data: 'create_vc_giam100k' },
        ],
        [
          { text: '📋 Danh Sách Voucher', callback_data: 'cmd_vouchers' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    });
    return;
  }

  const parts = trimmed.split(/\s+/);
  const code = parts[0].toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const rawVal = parts[1] ? parseFloat(parts[1]) : 0;
  const typeParam = parts[2]?.toLowerCase();
  const discountType = typeParam === 'fixed' || rawVal > 100 ? 'fixed' : 'percent';
  const days = parts[3] ? parseInt(parts[3]) : 30;

  if (!code || isNaN(rawVal) || rawVal <= 0) {
    await sendTelegramResponse(
      chatId,
      '⚠️ <b>Sai cú pháp!</b>\nVui lòng nhập đúng: <code>/voucher create &lt;MÃ&gt; &lt;GIÁ_TRỊ&gt; [percent|fixed]</code>\n\n<i>Ví dụ: <code>/voucher create NIKE20 20 percent</code></i>'
    );
    return;
  }

  try {
    const validUntil = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const [result] = await db.insert(vouchers).values({
      code,
      value: String(rawVal),
      discountType,
      status: 'active',
      usageLimit: 500,
      usageLimitPerUser: 1,
      validUntil,
      description: `Tạo từ Telegram Bot bởi ${session.fullName}`,
    });

    await logBotOperation(session, 'CREATE_VOUCHER', 'vouchers', (result as any).insertId, {
      code,
      value: rawVal,
      discountType,
    });

    const valStr =
      discountType === 'percent' ? `${rawVal}%` : `${Number(rawVal).toLocaleString('vi-VN')}₫`;
    await sendTelegramResponse(
      chatId,
      `🎉 <b>ĐÃ TẠO MÃ GIẢM GIÁ THÀNH CÔNG!</b>\n────────────────\n🎟️ Mã: <code>${code}</code>\n💰 Giảm giá: <b>${valStr}</b>\n📅 Hạn dùng: ${days} ngày (đến ${validUntil.toLocaleDateString('vi-VN')})\n🟢 Trạng thái: <b>Đang hoạt động</b>`,
      {
        inline_keyboard: [
          [{ text: '📋 Xem Danh Sách Voucher', callback_data: 'cmd_vouchers' }],
          [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleVoucherCreate:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi tạo voucher: ${err?.message || 'Có thể mã đã tồn tại'}`
    );
  }
}

/**
 * Tra cứu chi tiết voucher (/voucher check <mã>)
 */
async function handleVoucherCheck(chatId: number | string, codeQuery: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Tra cứu voucher');
    return;
  }

  const clean = codeQuery.trim().toUpperCase();
  if (!clean) {
    await sendTelegramResponse(
      chatId,
      '💡 <b>Cú pháp:</b> <code>/voucher check &lt;MÃ_VOUCHER&gt;</code>'
    );
    return;
  }

  try {
    const [v] = await db
      .select()
      .from(vouchers)
      .where(and(eq(vouchers.code, clean), isNull(vouchers.deletedAt)))
      .limit(1);

    if (!v) {
      await sendTelegramResponse(
        chatId,
        `❌ Không tìm thấy mã giảm giá: <code>${escapeHtml(clean)}</code>.`
      );
      return;
    }

    const discountStr =
      v.discountType === 'percent' ? `${v.value}%` : `${Number(v.value).toLocaleString('vi-VN')}₫`;
    const stIcon = v.status === 'active' ? '🟢 Đang bật' : '🔴 Đã tắt';
    const expStr = v.validUntil
      ? new Date(v.validUntil).toLocaleDateString('vi-VN')
      : 'Vô thời hạn';

    const text = `
🎟️ <b>[ CHI TIẾT VOUCHER: ${v.code} ]</b>
────────────────
• <b>Mức giảm:</b> <b>${discountStr}</b>
• <b>Loại giảm:</b> ${v.discountType === 'percent' ? 'Phần trăm (%)' : 'Số tiền cố định (₫)'}
• <b>Trạng thái:</b> ${stIcon}
• <b>Lượt dùng tối đa:</b> ${v.usageLimit || 'Không giới hạn'}
• <b>Hạn sử dụng:</b> ${expStr}
• <b>Mô tả:</b> ${escapeHtml(v.description || 'Không có')}
────────────────
    `.trim();

    const toggleText = v.status === 'active' ? '🔴 Tắt Mã Này' : '🟢 Bật Mã Này';
    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: toggleText, callback_data: `toggle_voucher_${v.id}` }],
        [{ text: '📋 Danh Sách Voucher', callback_data: 'cmd_vouchers' }],
        [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
      ],
    });
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleVoucherCheck:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tra cứu voucher.');
  }
}

async function handleAuditLogs(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem nhật ký quản trị');
    return;
  }

  if (!hasStaffPermission(session, ['read:audit_logs', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:audit_logs');
    return;
  }

  try {
    const logs = await db
      .select({
        id: adminActivityLogs.id,
        action: adminActivityLogs.action,
        entityType: adminActivityLogs.entityType,
        entityId: adminActivityLogs.entityId,
        createdAt: adminActivityLogs.createdAt,
        adminName: adminUsers.fullName,
        adminUsername: adminUsers.username,
      })
      .from(adminActivityLogs)
      .leftJoin(adminUsers, eq(adminActivityLogs.adminUserId, adminUsers.id))
      .orderBy(desc(adminActivityLogs.createdAt))
      .limit(5);

    if (logs.length === 0) {
      await sendTelegramResponse(
        chatId,
        'Chưa có nhật ký hoạt động nào.',
        getEnterpriseMenuKeyboard(session)
      );
      return;
    }

    let listText = '';
    logs.forEach((l, idx) => {
      const time = formatVietnamDateTime(l.createdAt);
      const actor = l.adminName || l.adminUsername || 'Hệ thống';
      listText += `${idx + 1}. <b>${escapeHtml(l.action)}</b> [${escapeHtml(l.entityType || 'sys')}]\n   • Bởi: <b>${escapeHtml(actor)}</b> lúc ${time}\n`;
    });

    const text = `
📋 <b>[ 5 HÀNH ĐỘNG QUẢN TRỊ GẦN NHẤT ]</b>
────────────────
${listText}────────────────
<i>👉 Xem chi tiết tại Web Admin &gt; Lịch sử hoạt động (Audit Logs).</i>
    `.trim();

    await sendTelegramResponse(chatId, text, getEnterpriseMenuKeyboard(session));
  } catch (err) {
    console.error('[Telegram Bot] Error in handleAuditLogs:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi tra cứu audit logs.');
  }
}

/**
 * Chi tiết đơn hàng theo mã
 */
async function handleDonHang(chatId: number | string, orderParam?: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Tra cứu chi tiết đơn hàng');
    return;
  }

  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'read:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:orders');
    return;
  }

  const code = orderParam?.replace(/^#/, '').trim();
  if (!code) {
    await sendTelegramResponse(
      chatId,
      'ℹ️ <b>Cách tra cứu đơn:</b>\nVui lòng gõ kèm mã đơn hàng. Ví dụ:\n/order TS-888999',
      getEnterpriseMenuKeyboard(session)
    );
    return;
  }

  try {
    let [order] = await db
      .select()
      .from(orders)
      .where(or(eq(orders.orderNumber, code), like(orders.orderNumber, `%${code}%`)))
      .limit(1);

    if (!order) {
      // Tìm kiếm thông minh theo SĐT hoặc thông tin khách hàng trong địa chỉ đơn
      const candidateOrders = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          total: orders.total,
          status: orders.status,
          placedAt: orders.placedAt,
          shippingAddressSnapshot: orders.shippingAddressSnapshot,
        })
        .from(orders)
        .where(like(orders.shippingAddressSnapshot, `%${code}%`))
        .orderBy(desc(orders.placedAt))
        .limit(5);

      if (candidateOrders.length === 1) {
        const [singleMatch] = await db
          .select()
          .from(orders)
          .where(eq(orders.id, candidateOrders[0].id))
          .limit(1);
        order = singleMatch;
      } else if (candidateOrders.length > 1) {
        let listText = `🔍 <b>Tìm thấy ${candidateOrders.length} đơn hàng khớp với "${escapeHtml(code)}":</b>\n────────────────\n`;
        const buttons: any[] = [];
        candidateOrders.forEach((o, idx) => {
          const totalStr = Number(o.total || 0).toLocaleString('vi-VN');
          const time = formatVietnamDateTime(o.placedAt);
          listText += `${idx + 1}. Đơn <code>#${escapeHtml(o.orderNumber)}</code> - <b>${totalStr}₫</b> (${o.status})\n   • Thời gian: ${time}\n`;
          buttons.push([
            { text: `👁️ Xem Đơn #${o.orderNumber}`, callback_data: `view_order_${o.orderNumber}` },
          ]);
        });
        listText += `────────────────\n<i>👉 Bấm vào các nút bên dưới để xem chi tiết từng đơn.</i>`;
        buttons.push([{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }]);
        await sendTelegramResponse(chatId, listText, { inline_keyboard: buttons });
        return;
      }
    }

    if (!order) {
      await sendTelegramResponse(
        chatId,
        `❌ Không tìm thấy đơn hàng nào khớp với mã: <code>${escapeHtml(code)}</code>.`
      );
      return;
    }

    const items = await db
      .select({
        productName: orderItems.productName,
        quantity: orderItems.quantity,
        unitPrice: orderItems.unitPrice,
        size: orderItems.size,
        color: orderItems.color,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    let itemsText = '';
    items.forEach((it, idx) => {
      const priceFormatted = (parseFloat(it.unitPrice) || 0).toLocaleString('vi-VN');
      const vInfo = [
        it.size ? `Size ${escapeHtml(it.size)}` : '',
        it.color ? escapeHtml(it.color) : '',
      ]
        .filter(Boolean)
        .join(' - ');
      itemsText += `   ${idx + 1}. ${escapeHtml(it.productName)} (${vInfo}) x${it.quantity} - ${priceFormatted}₫\n`;
    });

    let snap: any = null;
    if (order.shippingAddressSnapshot) {
      try {
        snap =
          typeof order.shippingAddressSnapshot === 'string'
            ? JSON.parse(order.shippingAddressSnapshot)
            : order.shippingAddressSnapshot;
      } catch (e) {
        console.error('[Telegram Bot] Failed to parse shippingAddressSnapshot:', e);
      }
    }

    const customerName =
      snap?.name ||
      snap?.recipientName ||
      snap?.fullName ||
      `Khách hàng #${order.userId || 'Vãng lai'}`;

    let phoneDec = order.phone;
    if (snap?.phone) {
      try {
        phoneDec = decrypt(snap.phone);
      } catch {}
    }
    if (!phoneDec || phoneDec === '***') phoneDec = 'Chưa cập nhật';

    let emailDec = order.email;
    if (snap?.email) {
      try {
        emailDec = decrypt(snap.email);
      } catch {}
    } else if (order.email && order.email !== '***') {
      try {
        emailDec = decrypt(order.email);
      } catch {}
    }
    if (!emailDec || emailDec === '***') emailDec = 'Chưa cập nhật';

    const rawStreet = snap?.address || snap?.addressLine || snap?.street || '';
    let streetDec = rawStreet;
    if (rawStreet) {
      try {
        streetDec = decrypt(rawStreet);
      } catch {}
    }
    const addrStr =
      [streetDec, snap?.ward, snap?.district, snap?.city].filter(Boolean).join(', ') ||
      'Chưa cập nhật';

    const statusMap: Record<string, string> = {
      pending: '⏳ Chờ xử lý',
      pending_payment_confirmation: '⏳ Chờ xác nhận TT',
      payment_received: '💳 Đã nhận thanh toán',
      confirmed: '✅ Đã xác nhận',
      processing: '📦 Đang đóng gói',
      shipped: '🚚 Đang giao hàng',
      delivered: '🎉 Đã giao thành công',
      cancelled: '❌ Đã hủy',
      refunded: '↩️ Đã hoàn tiền',
    };

    const isCOD = (order.paymentMethod || '').toLowerCase() === 'cod';
    let paymentFormatted = '';
    if (order.paymentStatus === 'paid') {
      paymentFormatted = isCOD ? '✅ Đã thu tiền (COD)' : '✅ Đã thanh toán';
    } else {
      paymentFormatted = isCOD ? '⏳ Thu tiền khi giao (COD)' : '⏳ Chưa thanh toán';
    }

    const subtotalFormatted = (parseFloat(order.subtotal || '0') || 0).toLocaleString('vi-VN');
    const shippingFeeFormatted = (parseFloat(order.shippingFee || '0') || 0).toLocaleString(
      'vi-VN'
    );
    const discountVal =
      parseFloat(order.discount || '0') +
      parseFloat(order.voucherDiscount || '0') +
      parseFloat(order.membershipDiscount || '0');
    const discountFormatted = discountVal > 0 ? `-${discountVal.toLocaleString('vi-VN')}₫` : null;
    const totalFormatted = (parseFloat(order.total) || 0).toLocaleString('vi-VN');
    const orderTime = formatVietnamDateTime(order.placedAt);

    const canManage = hasStaffPermission(session, [
      'manage_orders',
      'manage:orders',
      'write:orders',
      'all',
    ]);
    const actionButtons: any[] = [];

    if (canManage) {
      const currentSt = order.status || 'pending';

      // 1. Hàng nút chính: Chuyển bước tiếp theo theo State Machine của hệ thống
      const mainRow: any[] = [];
      if (currentSt === 'pending') {
        mainRow.push({ text: `✅ Duyệt Đơn`, callback_data: `confirm_${order.orderNumber}` });
      } else if (currentSt === 'pending_payment_confirmation') {
        mainRow.push({ text: `💳 Xác Nhận TT`, callback_data: `pay_order_${order.orderNumber}` });
      } else if (currentSt === 'confirmed' || currentSt === 'payment_received') {
        mainRow.push({
          text: `📦 Bắt Đầu Đóng Gói`,
          callback_data: `pack_order_${order.orderNumber}`,
        });
      } else if (currentSt === 'processing') {
        mainRow.push({
          text: `🚚 Xuất Kho / Giao Hàng`,
          callback_data: `ship_order_${order.orderNumber}`,
        });
      } else if (currentSt === 'shipped') {
        mainRow.push({
          text: `🎉 Xác Nhận Đã Giao`,
          callback_data: `deliver_order_${order.orderNumber}`,
        });
      }

      if (mainRow.length > 0) {
        actionButtons.push(mainRow);
      }

      // 2. Hàng nút phụ: Xác nhận TT (nếu là chuyển khoản/online chưa TT) hoặc Hủy đơn
      const secondaryRow: any[] = [];
      if (
        order.paymentStatus !== 'paid' &&
        currentSt !== 'cancelled' &&
        currentSt !== 'delivered'
      ) {
        if (!isCOD && currentSt !== 'pending_payment_confirmation') {
          secondaryRow.push({
            text: `💳 Xác Nhận TT`,
            callback_data: `pay_order_${order.orderNumber}`,
          });
        }
      }

      if (currentSt !== 'cancelled' && currentSt !== 'delivered' && currentSt !== 'refunded') {
        secondaryRow.push({
          text: `❌ Hủy Đơn`,
          callback_data: `cancel_prompt_${order.orderNumber}`,
        });
      }

      if (secondaryRow.length > 0) {
        actionButtons.push(secondaryRow);
      }
    }

    // 3. Hàng nút điều hướng
    actionButtons.push([
      { text: '🔄 Làm Mới', callback_data: `view_order_${order.orderNumber}` },
      { text: '🔙 Quay Lại Menu', callback_data: 'cmd_menu' },
    ]);

    const paymentMethodMapVi: Record<string, string> = {
      cod: 'COD',
      bank_transfer: 'Chuyển khoản VietQR',
      bank: 'Chuyển khoản VietQR',
      momo: 'Ví MoMo',
      vnpay: 'VNPAY',
    };
    const pmText =
      paymentMethodMapVi[(order.paymentMethod || '').toLowerCase()] ||
      (order.paymentMethod || 'COD').toUpperCase();

    const text = `
🛒 <b>[ CHI TIẾT ĐƠN HÀNG #${escapeHtml(order.orderNumber)} ]</b>
────────────────
<b>Khách hàng:</b> ${escapeHtml(customerName)} (#${order.userId || 'Vãng lai'})
<b>Số điện thoại:</b> <code>${escapeHtml(phoneDec)}</code>
<b>Email:</b> ${escapeHtml(emailDec)}
<b>Địa chỉ giao:</b> ${escapeHtml(addrStr)}
<b>Thời gian đặt:</b> ${escapeHtml(orderTime)}
<b>Phương thức TT:</b> ${escapeHtml(pmText)} (${paymentFormatted})
<b>Trạng thái:</b> <b>${statusMap[order.status || ''] || escapeHtml(order.status?.toUpperCase() || '')}</b>
${order.notes ? `<b>Ghi chú giao:</b> <i>${escapeHtml(order.notes)}</i>\n` : ''}────────────────
<b>Sản phẩm đã đặt:</b>
${itemsText || '   (Không có sản phẩm)\n'}────────────────
Tạm tính: ${subtotalFormatted}₫ | Phí ship: ${shippingFeeFormatted}₫
${discountFormatted ? `Giảm giá: <b>${discountFormatted}</b>\n` : ''}💰 <b>TỔNG CỘNG:</b> <b>${totalFormatted}₫</b>
    `.trim();

    await sendTelegramResponse(chatId, text, { inline_keyboard: actionButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleDonHang:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi tra cứu chi tiết đơn hàng.');
  }
}

/**
 * Tra cứu khách hàng theo SĐT / Email / Tên / ID (Giải mã PII chuẩn Doanh nghiệp)
 */
async function handleUserLookup(chatId: number | string, keyword: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Tra cứu thông tin khách hàng');
    return;
  }

  if (!hasStaffPermission(session, ['manage_users', 'read:users', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:users');
    return;
  }

  try {
    const tierMapVi: Record<string, string> = {
      bronze: 'Đồng',
      silver: 'Bạc',
      gold: 'Vàng',
      platinum: 'Bạch Kim',
      diamond: 'Kim Cương',
    };

    const normKey = keyword.trim().toLowerCase();
    const isNumericId = /^\d+$/.test(normKey);
    const isEmail = normKey.includes('@');
    const emailHashVal = isEmail ? hashEmail(normKey) : null;

    const matchedUsers: any[] = [];

    // 1. Tìm trực tiếp qua emailHash nếu là email
    if (emailHashVal) {
      const directUsers = await db
        .select({
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          fullName: users.fullName,
          email: users.email,
          emailEncrypted: users.emailEncrypted,
          phone: users.phone,
          phoneEncrypted: users.phoneEncrypted,
          membershipTier: users.membershipTier,
          lifetimePoints: users.lifetimePoints,
          availablePoints: users.availablePoints,
          isActive: users.isActive,
          isBanned: users.isBanned,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.emailHash, emailHashVal))
        .limit(3);

      for (const u of directUsers) {
        let pDec = u.phoneEncrypted ? decrypt(u.phoneEncrypted) : '';
        if (!pDec && u.phone && u.phone !== '***') pDec = decrypt(u.phone);
        let eDec = u.emailEncrypted ? decrypt(u.emailEncrypted) : '';
        if (!eDec && u.email && u.email !== '***') eDec = decrypt(u.email);
        const name =
          [u.firstName, u.lastName].filter(Boolean).join(' ') ||
          u.fullName ||
          `Khách hàng #${u.id}`;
        matchedUsers.push({
          ...u,
          name,
          phoneDec: pDec || 'Chưa cập nhật',
          emailDec: eDec || normKey,
        });
      }
    }

    // 2. Nếu chưa tìm thấy hoặc từ khóa là tên/sđt/id: quét và giải mã ứng viên
    if (matchedUsers.length === 0) {
      const candidates = await db
        .select({
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          fullName: users.fullName,
          email: users.email,
          emailEncrypted: users.emailEncrypted,
          phone: users.phone,
          phoneEncrypted: users.phoneEncrypted,
          membershipTier: users.membershipTier,
          lifetimePoints: users.lifetimePoints,
          availablePoints: users.availablePoints,
          isActive: users.isActive,
          isBanned: users.isBanned,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(isNull(users.deletedAt))
        .orderBy(desc(users.createdAt))
        .limit(200);

      for (const u of candidates) {
        let pDec = u.phoneEncrypted ? decrypt(u.phoneEncrypted) : '';
        if (!pDec && u.phone && u.phone !== '***') pDec = decrypt(u.phone);
        let eDec = u.emailEncrypted ? decrypt(u.emailEncrypted) : '';
        if (!eDec && u.email && u.email !== '***') eDec = decrypt(u.email);
        const name = [u.firstName, u.lastName].filter(Boolean).join(' ') || u.fullName || '';

        const matchId = isNumericId && u.id === Number(normKey);
        const matchPhone = pDec && pDec.includes(normKey);
        const matchEmail = eDec && eDec.toLowerCase().includes(normKey);
        const matchName = name && name.toLowerCase().includes(normKey);

        if (matchId || matchPhone || matchEmail || matchName) {
          matchedUsers.push({
            ...u,
            name: name || `Khách hàng #${u.id}`,
            phoneDec: pDec || 'Chưa cập nhật',
            emailDec: eDec || 'Chưa cập nhật',
          });
          if (matchedUsers.length >= 3) break;
        }
      }
    }

    // 3. Nếu vẫn chưa có trong bảng users, thử tìm qua bảng orders (khách đặt hàng vãng lai)
    if (matchedUsers.length === 0) {
      const recentOrders = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          userId: orders.userId,
          shippingAddressSnapshot: orders.shippingAddressSnapshot,
          total: orders.total,
          placedAt: orders.placedAt,
        })
        .from(orders)
        .orderBy(desc(orders.placedAt))
        .limit(50);

      for (const o of recentOrders) {
        if (!o.shippingAddressSnapshot) continue;
        try {
          const snap =
            typeof o.shippingAddressSnapshot === 'string'
              ? JSON.parse(o.shippingAddressSnapshot)
              : o.shippingAddressSnapshot;
          let oEmail = snap.email ? decrypt(snap.email) : '';
          let oPhone = snap.phone ? decrypt(snap.phone) : '';
          let oName = snap.name || 'Khách vãng lai';

          const matchEmail = oEmail && oEmail.toLowerCase().includes(normKey);
          const matchPhone = oPhone && oPhone.includes(normKey);
          const matchName = oName && oName.toLowerCase().includes(normKey);

          if (matchEmail || matchPhone || matchName) {
            matchedUsers.push({
              id: o.userId || 0,
              name: oName,
              phoneDec: oPhone || 'Chưa cập nhật',
              emailDec: oEmail || normKey,
              membershipTier: 'bronze',
              availablePoints: 0,
              isBanned: 0,
              createdAt: o.placedAt,
            });
            break;
          }
        } catch {}
      }
    }

    if (matchedUsers.length === 0) {
      await sendTelegramResponse(
        chatId,
        `❌ Không tìm thấy khách hàng nào khớp với từ khóa: <code>${escapeHtml(keyword)}</code>.`
      );
      return;
    }

    let responseText = `🔍 <b>[ KẾT QUẢ TÌM KIẾM KHÁCH HÀNG: "${escapeHtml(keyword)}" ]</b>\n────────────────\n`;
    const actionButtons: any[] = [];

    for (const u of matchedUsers) {
      const tierName = tierMapVi[(u.membershipTier || 'bronze').toLowerCase()] || u.membershipTier;
      const statusIcon = u.isBanned ? '🔴 Đã bị khóa' : '🟢 Hoạt động';
      const createdDate = formatVietnamDate(u.createdAt);

      responseText +=
        `👤 <b>${escapeHtml(u.name)}</b> (ID: <code>#${u.id}</code>)\n` +
        `• Hạng: <b>${escapeHtml(tierName)}</b> | Điểm: <b>${u.availablePoints || 0} pts</b> (${statusIcon})\n` +
        `• SĐT: <code>${escapeHtml(u.phoneDec)}</code>\n` +
        `• Email: <code>${escapeHtml(u.emailDec)}</code>\n` +
        `• Ngày tạo: ${createdDate}\n────────────────\n`;

      if (u.id > 0) {
        actionButtons.push([
          { text: `🛒 Lịch Sử Đơn #${u.id}`, callback_data: `user_orders_${u.id}` },
          {
            text: u.isBanned ? `🔓 Mở Khóa #${u.id}` : `🔒 Khóa TK #${u.id}`,
            callback_data: `toggle_ban_${u.id}`,
          },
        ]);
      }
    }

    actionButtons.push([{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }]);
    await sendTelegramResponse(chatId, responseText.trim(), { inline_keyboard: actionButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleUserLookup:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi tìm kiếm khách hàng.');
  }
}

async function handleUserView(chatId: number | string, userId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem hồ sơ khách hàng');
    return;
  }
  if (!hasStaffPermission(session, ['manage_users', 'read:users', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:users');
    return;
  }

  try {
    const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!u) {
      await sendTelegramResponse(chatId, `❌ Không tìm thấy khách hàng #${userId}.`);
      return;
    }

    let phoneDec = u.phoneEncrypted ? decrypt(u.phoneEncrypted) : '';
    if (!phoneDec && u.phone && u.phone !== '***') phoneDec = decrypt(u.phone);
    let emailDec = u.emailEncrypted ? decrypt(u.emailEncrypted) : '';
    if (!emailDec && u.email && u.email !== '***') emailDec = decrypt(u.email);
    let name =
      [u.firstName, u.lastName].filter(Boolean).join(' ') || u.fullName || `Khách hàng #${u.id}`;

    // Lấy thông tin đơn hàng & chi tiêu
    const [orderStats] = await db
      .select({
        totalSpent: sql<number>`COALESCE(SUM(CAST(${orders.total} AS DECIMAL(15,2))), 0)`,
        orderCount: sql<number>`COUNT(${orders.id})`,
        latestAddress: sql<string>`MAX(${orders.shippingAddressSnapshot})`,
      })
      .from(orders)
      .where(and(eq(orders.userId, userId), sql`${orders.status} NOT IN ('cancelled')`));

    let addrStr = 'Chưa có';
    if (orderStats?.latestAddress) {
      try {
        const snap =
          typeof orderStats.latestAddress === 'string'
            ? JSON.parse(orderStats.latestAddress)
            : orderStats.latestAddress;
        if (!name && snap?.name) name = snap.name;
        if (!phoneDec && snap?.phone) phoneDec = decrypt(snap.phone);
        const rawStreet = snap?.street || snap?.address || snap?.addressLine || '';
        const streetDec = rawStreet ? decrypt(rawStreet) : '';
        addrStr = [streetDec, snap?.ward, snap?.district, snap?.city].filter(Boolean).join(', ');
      } catch {}
    }

    const tierMapVi: Record<string, string> = {
      bronze: 'Đồng',
      silver: 'Bạc',
      gold: 'Vàng',
      platinum: 'Bạch Kim',
      diamond: 'Kim Cương',
    };
    const tierText = tierMapVi[(u.membershipTier || 'bronze').toLowerCase()] || u.membershipTier;
    const spentFormatted = Number(orderStats?.totalSpent || 0).toLocaleString('vi-VN');

    const text = `
👤 <b>[ HỒ SƠ KHÁCH HÀNG #${u.id} ]</b>
────────────────
<b>Họ và tên:</b> <b>${escapeHtml(name)}</b>
<b>Hạng thành viên:</b> <b>${escapeHtml(tierText)}</b>
<b>Điểm khả dụng:</b> <b>${u.availablePoints || 0} pts</b> (Tích lũy: ${u.lifetimePoints || 0} pts)
<b>Số điện thoại:</b> <code>${escapeHtml(phoneDec)}</code>
<b>Email:</b> <code>${escapeHtml(emailDec)}</code>
<b>Địa chỉ gần nhất:</b> ${escapeHtml(addrStr)}
<b>Trạng thái tài khoản:</b> ${u.isBanned ? '🔴 <b>BỊ KHÓA</b>' : '🟢 <b>HOẠT ĐỘNG</b>'}
────────────────
💰 <b>Tổng chi tiêu:</b> <b>${spentFormatted}₫</b> (${orderStats?.orderCount || 0} đơn hàng thành công)
📅 <b>Ngày đăng ký:</b> ${formatVietnamDateTime(u.createdAt)}
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [
          { text: `🛒 Xem Đơn Của KH #${u.id}`, callback_data: `user_orders_${u.id}` },
          {
            text: u.isBanned ? `🔓 Mở Khóa Tài Khoản` : `🔒 Khóa Tài Khoản`,
            callback_data: `toggle_ban_${u.id}`,
          },
        ],
        [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleUserView:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải hồ sơ khách hàng.');
  }
}

/**
 * Xem danh sách đơn hàng của khách hàng
 */
async function handleUserOrders(chatId: number | string, userId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem lịch sử đơn hàng của khách');
    return;
  }
  if (!hasStaffPermission(session, ['manage_orders', 'read:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:orders');
    return;
  }

  try {
    const userOrders = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        total: orders.total,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        placedAt: orders.placedAt,
      })
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.placedAt))
      .limit(5);

    if (userOrders.length === 0) {
      await sendTelegramResponse(chatId, `Khách hàng #${userId} chưa phát sinh đơn hàng nào.`, {
        inline_keyboard: [[{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }]],
      });
      return;
    }

    const statusMapVi: Record<string, string> = {
      pending: '⏳ Chờ xử lý',
      pending_payment_confirmation: '⏳ Chờ xác nhận TT',
      payment_received: '💳 Đã nhận TT',
      confirmed: '✅ Đã duyệt',
      processing: '📦 Đang đóng gói',
      shipped: '🚚 Đang giao',
      delivered: '🎉 Đã giao',
      cancelled: '❌ Đã hủy',
      refunded: '↩️ Đã hoàn tiền',
    };

    let listText = '';
    const buttons: any[] = [];
    userOrders.forEach((o, idx) => {
      const st = statusMapVi[o.status || ''] || o.status;
      const total = Number(o.total || 0).toLocaleString('vi-VN');
      const time = formatVietnamDateTime(o.placedAt);
      listText += `${idx + 1}. <code>#${escapeHtml(o.orderNumber)}</code> - <b>${total}₫</b>\n   • ${st} (${time})\n`;
      buttons.push([
        { text: `👁️ Xem Đơn #${o.orderNumber}`, callback_data: `view_order_${o.orderNumber}` },
      ]);
    });

    buttons.push([{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }]);

    const text = `
🛒 <b>[ LỊCH SỬ ĐƠN HÀNG CỦA KHÁCH #${userId} ]</b>
────────────────
${listText}────────────────
<i>👉 Chạm vào đơn hàng bất kỳ để duyệt hoặc xem chi tiết:</i>
    `.trim();

    await sendTelegramResponse(chatId, text, { inline_keyboard: buttons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleUserOrders:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải lịch sử đơn hàng của khách.');
  }
}

/**
 * Khóa hoặc Mở khóa tài khoản khách hàng
 */
async function handleUserToggleBan(chatId: number | string, userId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Khóa / Mở khóa tài khoản khách hàng');
    return;
  }
  if (!hasStaffPermission(session, ['manage_users', 'write:users', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_users');
    return;
  }

  try {
    const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!u) {
      await sendTelegramResponse(chatId, `❌ Không tìm thấy khách hàng #${userId}.`);
      return;
    }

    const newBanState = !u.isBanned;
    await db
      .update(users)
      .set({ isBanned: newBanState ? 1 : 0 })
      .where(eq(users.id, userId));

    await logBotOperation(
      session,
      newBanState ? 'BAN_USER_TELEGRAM' : 'UNBAN_USER_TELEGRAM',
      'users',
      userId,
      {
        previousIsBanned: u.isBanned,
        isBanned: newBanState ? 1 : 0,
      }
    );

    const statusMsg = newBanState ? '🔒 ĐÃ KHÓA TÀI KHOẢN' : '🔓 ĐÃ MỞ KHÓA TÀI KHOẢN';
    await sendTelegramResponse(
      chatId,
      `✅ <b>${statusMsg} THÀNH CÔNG!</b>\n────────────────\nKhách hàng <code>#${userId}</code> hiện đang ở trạng thái: <b>${newBanState ? 'Bị khóa' : 'Hoạt động'}</b>.\nThao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: `👤 Xem Lại KH #${userId}`, callback_data: `view_user_${userId}` }],
          [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
        ],
      }
    );
  } catch (err) {
    console.error('[Telegram Bot] Error in handleUserToggleBan:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi thay đổi trạng thái tài khoản.');
  }
}

/**
 * Tra cứu sản phẩm
 */
async function handleProductLookup(chatId: number | string, keyword: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Tra cứu thông tin sản phẩm');
    return;
  }

  if (!hasStaffPermission(session, ['view_products', 'manage_products', 'all'])) {
    await promptPermissionDenied(chatId, session, 'view_products');
    return;
  }

  try {
    const matchedProducts = await db
      .select({
        id: products.id,
        name: products.name,
        priceCache: products.priceCache,
      })
      .from(products)
      .where(like(products.name, `%${keyword}%`))
      .limit(3);

    if (matchedProducts.length === 0) {
      await sendTelegramResponse(
        chatId,
        `❌ Không tìm thấy mẫu giày nào khớp với từ khóa: <code>${escapeHtml(keyword)}</code>.`
      );
      return;
    }

    let responseText = `🔍 <b>[ KẾT QUẢ TÌM SẢN PHẨM: "${escapeHtml(keyword)}" ]</b>\n────────────────\n`;
    for (const p of matchedProducts) {
      const variants = await db
        .select({
          sku: productVariants.sku,
          size: productVariants.size,
          quantity: inventory.quantity,
        })
        .from(productVariants)
        .leftJoin(inventory, eq(inventory.productVariantId, productVariants.id))
        .where(eq(productVariants.productId, p.id));

      let totalStock = 0;
      let variantLines = '';
      variants.forEach((v) => {
        const qty = v.quantity || 0;
        totalStock += qty;
        variantLines += `   • Size ${escapeHtml(v.size || 'N/A')}: ${qty > 0 ? `${qty} đôi` : '🔴 Hết hàng'}\n`;
      });

      const priceFormatted = (parseFloat(p.priceCache) || 0).toLocaleString('vi-VN');
      responseText += `👟 <b>${escapeHtml(p.name)}</b> - <b>${priceFormatted}₫</b>\n<b>Tổng tồn kho:</b> ${totalStock} đôi\n<b>Chi tiết từng size:</b>\n${variantLines || '   (Chưa có size)\n'}────────────────\n`;
    }

    await sendTelegramResponse(chatId, responseText.trim(), getEnterpriseMenuKeyboard(session));
  } catch (err) {
    console.error('[Telegram Bot] Error in handleProductLookup:', err);
    await sendTelegramResponse(chatId, '❌ Có lỗi khi tìm kiếm sản phẩm.');
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// CÁC HUB ĐIỀU HÀNH & PHÂN HỆ MỞ RỘNG (47 PHÂN HỆ ADMIN WEB)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * 1. Hub Tài Chính, Báo Cáo & AI Giám Sát
 */
async function handleFinanceHub(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Phân hệ Tài chính & AI');
    return;
  }
  if (!hasStaffPermission(session, ['view_reports', 'read:reports', 'view:analytics', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:reports');
    return;
  }

  const [revToday] = await db
    .select({
      total: sql<number>`COALESCE(SUM(CAST(${orders.total} AS DECIMAL(15,2))), 0)`,
      count: sql<number>`COUNT(${orders.id})`,
    })
    .from(orders)
    .where(and(gte(orders.placedAt, sql`CURDATE()`), sql`${orders.status} NOT IN ('cancelled')`));

  const todayStr = Number(revToday?.total || 0).toLocaleString('vi-VN');

  const text = `
📊 <b>[ PHÂN HỆ 1: TÀI CHÍNH, BÁO CÁO &amp; AI GIÁM SÁT ]</b>
────────────────
💰 <b>Doanh thu hôm nay:</b> <b>${todayStr}₫</b> (${revToday?.count || 0} đơn)
🤖 <b>AI Fraud Detection:</b> 🟢 Hệ thống đang bảo vệ giao dịch thời gian thực

<i>👉 Chọn tác vụ tài chính bạn muốn xem bên dưới:</i>
  `.trim();

  await sendTelegramResponse(chatId, text, {
    inline_keyboard: [
      [
        { text: '📅 Hôm Nay', callback_data: 'cmd_revenue_today' },
        { text: '📈 7 Ngày Qua', callback_data: 'cmd_revenue_week' },
        { text: '📊 Tháng Này', callback_data: 'cmd_revenue_month' },
      ],
      [
        { text: '🤖 AI Giám Sát Rủi Ro', callback_data: 'cmd_ai_monitor' },
        { text: '📈 Phân Tích Chuyên Sâu', callback_data: 'view_page_analytics' },
      ],
      [
        { text: '🚚 Vận Chuyển & Phí Ship', callback_data: 'cmd_shipping' },
        { text: '💳 Cổng Thanh Toán', callback_data: 'view_page_settings' },
      ],
      [{ text: '🔙 Quay Lại Menu Chính', callback_data: 'cmd_menu' }],
    ],
  });
}

/**
 * AI Giám sát gian lận đơn hàng (AI Monitor)
 */
async function handleAIMonitor(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'AI Giám sát đơn hàng');
    return;
  }
  if (!hasStaffPermission(session, ['view_reports', 'read:reports', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:reports');
    return;
  }

  try {
    const highRiskOrders = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        total: orders.total,
        status: orders.status,
        paymentMethod: orders.paymentMethod,
        paymentStatus: orders.paymentStatus,
        placedAt: orders.placedAt,
      })
      .from(orders)
      .where(
        and(
          sql`CAST(${orders.total} AS DECIMAL(15,2)) >= 4000000`,
          sql`${orders.status} NOT IN ('cancelled', 'delivered')`
        )
      )
      .orderBy(desc(orders.placedAt))
      .limit(4);

    const buttons: any[] = [];
    let listText = '';

    if (highRiskOrders.length === 0) {
      listText =
        '✅ <b>Hệ thống an toàn!</b>\nKhông phát hiện đơn hàng nào có rủi ro cao hoặc giá trị bất thường cần can thiệp.\n';
    } else {
      highRiskOrders.forEach((o, idx) => {
        const total = Number(o.total || 0).toLocaleString('vi-VN');
        const time = formatVietnamDateTime(o.placedAt);
        listText +=
          `${idx + 1}. <code>#${escapeHtml(o.orderNumber)}</code> - <b>${total}₫</b>\n` +
          `   • PTTT: <b>${escapeHtml((o.paymentMethod || 'COD').toUpperCase())}</b> (${o.paymentStatus === 'paid' ? 'Đã TT' : 'Chưa TT'})\n` +
          `   • Đặt lúc: ${time} | ⚠️ <i>Giá trị đơn cao</i>\n`;
        buttons.push([
          {
            text: `👁️ Kiểm Tra Đơn #${o.orderNumber}`,
            callback_data: `view_order_${o.orderNumber}`,
          },
        ]);
      });
    }

    const text = `
🤖 <b>[ AI MONITOR - GIÁM SÁT RỦI RO &amp; GIAN LẬN ĐƠN HÀNG ]</b>
────────────────
${listText}────────────────
<i>👉 AI quét tự động các đơn hàng COD giá trị lớn hoặc bất thường để đề phòng đơn ảo, bom hàng.</i>
    `.trim();

    buttons.push([
      { text: '🔙 Hub Tài Chính', callback_data: 'cmd_finance_hub' },
      { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
    ]);

    await sendTelegramResponse(chatId, text, { inline_keyboard: buttons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleAIMonitor:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải dữ liệu AI Monitor.');
  }
}

/**
 * 2. Hub Đơn Hàng, Hậu Cần & Đổi Trả
 */
async function handleOrdersHub(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Phân hệ Đơn Hàng & Hậu Cần');
    return;
  }
  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'read:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:orders');
    return;
  }

  const [orderCounts] = await db
    .select({
      pending: sql<number>`SUM(CASE WHEN ${orders.status} IN ('pending', 'pending_payment_confirmation') THEN 1 ELSE 0 END)`,
      processing: sql<number>`SUM(CASE WHEN ${orders.status} IN ('confirmed', 'processing') THEN 1 ELSE 0 END)`,
      shipped: sql<number>`SUM(CASE WHEN ${orders.status} = 'shipped' THEN 1 ELSE 0 END)`,
    })
    .from(orders);

  const text = `
🛒 <b>[ PHÂN HỆ 2: QUẢN LÝ ĐƠN HÀNG, VẬN CHUYỂN &amp; ĐỔI TRẢ ]</b>
────────────────
📊 <b>Thống kê trạng thái đơn hàng:</b>
• ⏳ Chờ duyệt / Chờ TT: <b>${orderCounts?.pending || 0} đơn</b>
• 📦 Đang xử lý / Đóng gói: <b>${orderCounts?.processing || 0} đơn</b>
• 🚚 Đang giao trên đường: <b>${orderCounts?.shipped || 0} đơn</b>
────────────────
<i>👉 Chạm vào các nút bên dưới để điều hành:</i>
  `.trim();

  await sendTelegramResponse(chatId, text, {
    inline_keyboard: [
      [
        { text: '⏳ Đơn Chờ Xử Lý', callback_data: 'cmd_orders_pending' },
        { text: '🆕 5 Đơn Mới Nhất', callback_data: 'cmd_donmoi' },
      ],
      [
        { text: '🚚 Đơn Đang Giao', callback_data: 'cmd_shipping' },
        { text: '↩️ Đổi Trả RMA', callback_data: 'cmd_rma' },
      ],
      [
        { text: '💵 Yêu Cầu Hoàn Tiền', callback_data: 'view_page_refunds' },
        { text: '⚡ Tự Động Hóa Đơn', callback_data: 'view_page_automation' },
      ],
      [{ text: '🗑️ Thùng Rác Dữ Liệu', callback_data: 'cmd_trash' }],
      [{ text: '🔙 Quay Lại Menu Chính', callback_data: 'cmd_menu' }],
    ],
  });
}

/**
 * Quản lý đơn hàng đang vận chuyển (In-transit Shipping)
 */
async function handleShipping(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem đơn hàng đang vận chuyển');
    return;
  }
  if (!hasStaffPermission(session, ['manage_orders', 'read:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:orders');
    return;
  }

  try {
    const shippedOrders = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        total: orders.total,
        shippingFee: orders.shippingFee,
        placedAt: orders.placedAt,
        shippingAddressSnapshot: orders.shippingAddressSnapshot,
      })
      .from(orders)
      .where(eq(orders.status, 'shipped'))
      .orderBy(desc(orders.placedAt))
      .limit(5);

    if (shippedOrders.length === 0) {
      await sendTelegramResponse(
        chatId,
        '🚚 Hiện không có đơn hàng nào đang trong trạng thái vận chuyển (Shipped).',
        {
          inline_keyboard: [
            [{ text: '🔙 Hub Đơn Hàng', callback_data: 'cmd_orders_hub' }],
            [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
          ],
        }
      );
      return;
    }

    let listText = '';
    const buttons: any[] = [];
    shippedOrders.forEach((o, idx) => {
      let recipientName = 'Khách hàng';
      let city = 'Toàn quốc';
      if (o.shippingAddressSnapshot) {
        try {
          const snap =
            typeof o.shippingAddressSnapshot === 'string'
              ? JSON.parse(o.shippingAddressSnapshot)
              : o.shippingAddressSnapshot;
          if (snap?.name) recipientName = snap.name;
          if (snap?.city) city = snap.city;
        } catch {}
      }

      const total = Number(o.total || 0).toLocaleString('vi-VN');
      listText +=
        `${idx + 1}. <code>#${escapeHtml(o.orderNumber)}</code> - <b>${total}₫</b>\n` +
        `   • Người nhận: <b>${escapeHtml(recipientName)}</b> (${escapeHtml(city)})\n`;

      buttons.push([
        { text: `👁️ Xem #${o.orderNumber}`, callback_data: `view_order_${o.orderNumber}` },
        { text: `🎉 Đã Giao #${o.orderNumber}`, callback_data: `deliver_order_${o.orderNumber}` },
      ]);
    });

    const text = `
🚚 <b>[ DANH SÁCH ĐƠN HÀNG ĐANG VẬN CHUYỂN ]</b>
────────────────
${listText}────────────────
<i>👉 Khi shipper báo giao thành công, bấm "Đã Giao" để hoàn tất đơn hàng.</i>
    `.trim();

    buttons.push([
      { text: '🔙 Hub Đơn Hàng', callback_data: 'cmd_orders_hub' },
      { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
    ]);

    await sendTelegramResponse(chatId, text, { inline_keyboard: buttons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleShipping:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải danh sách đơn vận chuyển.');
  }
}

/**
 * Duyệt yêu cầu hoàn tiền RMA
 */
async function handleRMAApprove(chatId: number | string, rmaId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Duyệt yêu cầu hoàn tiền');
    return;
  }
  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'write:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_orders');
    return;
  }

  try {
    const numericId = Number(rmaId);
    const result = await updateRefundStatus(
      numericId,
      'approved',
      `Duyệt hoàn tiền qua Telegram Bot bởi ${session.fullName}`
    );

    await logBotOperation(session, 'APPROVE_REFUND_TELEGRAM', 'refund_requests', numericId, {
      result,
    });

    await sendTelegramResponse(
      chatId,
      `✅ <b>DUYỆT HOÀN TIỀN THÀNH CÔNG!</b>\n────────────────\nYêu cầu RMA <code>#${numericId}</code> đã được phê duyệt.\nKho hàng đã tự động hoàn số lượng sản phẩm.\nThực hiện bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '↩️ Danh Sách RMA', callback_data: 'cmd_rma' }],
          [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleRMAApprove:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi duyệt hoàn tiền: ${err?.message || 'Có lỗi xảy ra'}`
    );
  }
}

/**
 * Từ chối yêu cầu hoàn tiền RMA
 */
async function handleRMAReject(chatId: number | string, rmaId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Từ chối yêu cầu hoàn tiền');
    return;
  }
  if (!hasStaffPermission(session, ['manage_orders', 'manage:orders', 'write:orders', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_orders');
    return;
  }

  try {
    const numericId = Number(rmaId);
    await updateRefundStatus(
      numericId,
      'rejected',
      `Từ chối qua Telegram Bot bởi ${session.fullName}`
    );

    await logBotOperation(session, 'REJECT_REFUND_TELEGRAM', 'refund_requests', numericId, {});

    await sendTelegramResponse(
      chatId,
      `❌ <b>ĐÃ TỪ CHỐI YÊU CẦU HOÀN TIỀN #${numericId}!</b>\nThực hiện bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '↩️ Danh Sách RMA', callback_data: 'cmd_rma' }],
          [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleRMAReject:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi từ chối hoàn tiền: ${err?.message || 'Có lỗi xảy ra'}`
    );
  }
}

/**
 * 3. Hub Kho Hàng, Sản Phẩm & Chuỗi Cung Ứng
 */
async function handleInventoryHub(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Phân hệ Kho Hàng & Sản Phẩm');
    return;
  }
  if (
    !hasStaffPermission(session, [
      'manage_inventory',
      'manage:inventory',
      'read:inventory',
      'view_products',
      'all',
    ])
  ) {
    await promptPermissionDenied(chatId, session, 'read:inventory');
    return;
  }

  const [stockCounts] = await db
    .select({
      totalProducts: sql<number>`COUNT(DISTINCT ${products.id})`,
      lowStock: sql<number>`SUM(CASE WHEN ${inventory.quantity} < 10 THEN 1 ELSE 0 END)`,
    })
    .from(products)
    .leftJoin(productVariants, eq(products.id, productVariants.productId))
    .leftJoin(inventory, eq(productVariants.id, inventory.productVariantId));

  const text = `
📦 <b>[ PHÂN HỆ 3: KHO HÀNG, SẢN PHẨM &amp; CHUỖI CUNG ỨNG ]</b>
────────────────
📊 <b>Tình hình tổng quan:</b>
• Tổng mẫu sản phẩm: <b>${stockCounts?.totalProducts || 0} mẫu</b>
• Biến thể sắp hết hàng (&lt;10): <b>⚠️ ${stockCounts?.lowStock || 0} biến thể</b>
────────────────
<i>👉 Chạm vào các nút bên dưới để điều hành:</i>
  `.trim();

  await sendTelegramResponse(chatId, text, {
    inline_keyboard: [
      [
        { text: '⚠️ Cảnh Báo Tồn Kho Thấp', callback_data: 'cmd_kho' },
        { text: '🏭 Đơn Nhập Hàng PO', callback_data: 'cmd_po' },
      ],
      [
        { text: '📁 Danh Mục Sản Phẩm', callback_data: 'cmd_categories' },
        { text: '🔥 Top Bán Chạy', callback_data: 'cmd_products_top' },
      ],
      [
        { text: '🏪 Chuỗi Cửa Hàng Showroom', callback_data: 'view_page_stores' },
        { text: '📐 Bảng Size Giày Chuẩn', callback_data: 'view_page_size-charts' },
      ],
      [
        { text: '🏢 Kho Bãi & Nhà Cung Cấp', callback_data: 'cmd_warehouses_suppliers' },
        { text: '🎁 Combo Sản Phẩm', callback_data: 'cmd_combos' },
      ],
      [{ text: '🔙 Quay Lại Menu Chính', callback_data: 'cmd_menu' }],
    ],
  });
}

/**
 * Điều chỉnh tồn kho tức thì (+10, +5, -5)
 */
async function handleStockAdjust(chatId: number | string, invId: number, delta: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Điều chỉnh số lượng tồn kho');
    return;
  }
  if (
    !hasStaffPermission(session, ['manage_inventory', 'manage:inventory', 'write:inventory', 'all'])
  ) {
    await promptPermissionDenied(chatId, session, 'manage_inventory');
    return;
  }

  try {
    const [inv] = await db
      .select({
        id: inventory.id,
        quantity: inventory.quantity,
        productVariantId: inventory.productVariantId,
        productName: products.name,
        sku: productVariants.sku,
        size: productVariants.size,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.productVariantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(inventory.id, invId))
      .limit(1);

    if (!inv) {
      await sendTelegramResponse(chatId, `❌ Không tìm thấy bản ghi tồn kho #${invId}.`);
      return;
    }

    const newQty = Math.max(0, (inv.quantity || 0) + delta);

    await db.transaction(async (tx) => {
      await tx.update(inventory).set({ quantity: newQty }).where(eq(inventory.id, invId));
      await tx.insert(inventoryLogs).values({
        inventoryId: invId,
        adminId: session.adminId,
        quantityChange: delta,
        reason: 'manual_adjustment',
        referenceId: `bot_${session.username}`,
        notes: `Điều chỉnh ${delta > 0 ? '+' : ''}${delta} qua Telegram Bot bởi ${session.fullName}`,
      });
    });

    try {
      eventBus.publish('inventory.adjusted', {
        inventoryId: invId,
        quantityChange: delta,
        newStock: newQty,
      });
    } catch {}

    await logBotOperation(session, 'ADJUST_STOCK_TELEGRAM', 'inventory', invId, {
      sku: inv.sku,
      oldQuantity: inv.quantity,
      newQuantity: newQty,
      delta,
    });

    const text = `
✅ <b>ĐÃ ĐIỀU CHỈNH TỒN KHO THÀNH CÔNG!</b>
────────────────
👟 <b>Sản phẩm:</b> ${escapeHtml(inv.productName)}
🏷️ <b>SKU:</b> <code>${escapeHtml(inv.sku)}</code> (Size: ${inv.size || 'N/A'})
📊 <b>Tồn kho mới:</b> <b>${newQty} đôi</b> (${delta > 0 ? `+${delta}` : delta})
👤 <b>Thực hiện:</b> ${escapeHtml(session.fullName)}
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: '📦 Xem Lại Cảnh Báo Kho', callback_data: 'cmd_kho' }],
        [
          { text: '🔙 Menu Kho', callback_data: 'cmd_inventory_hub' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    });
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleStockAdjust:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi điều chỉnh tồn kho: ${err?.message || 'Có lỗi xảy ra'}`
    );
  }
}

/**
 * Duyệt đơn nhập PO tự động nhập kho
 */
async function handlePOApprove(chatId: number | string, poId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Duyệt đơn nhập hàng PO');
    return;
  }
  if (
    !hasStaffPermission(session, ['manage_inventory', 'manage:inventory', 'write:inventory', 'all'])
  ) {
    await promptPermissionDenied(chatId, session, 'manage_inventory');
    return;
  }

  try {
    const [po] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, poId)).limit(1);

    if (!po) {
      await sendTelegramResponse(chatId, `❌ Không tìm thấy đơn nhập PO #${poId}.`);
      return;
    }

    if (po.status === 'received') {
      await sendTelegramResponse(
        chatId,
        `ℹ️ Đơn nhập PO #${po.poNumber} đã được nhập kho trước đó.`
      );
      return;
    }

    await db.transaction(async (tx) => {
      await tx
        .update(purchaseOrders)
        .set({
          status: 'received',
          receivedAt: new Date(),
          notes: po.notes
            ? `${po.notes} | Duyệt qua Telegram Bot bởi ${session.fullName}`
            : `Duyệt qua Telegram Bot bởi ${session.fullName}`,
          updatedAt: new Date(),
        })
        .where(eq(purchaseOrders.id, poId));

      const poItems = await tx
        .select()
        .from(purchaseOrderItems)
        .where(eq(purchaseOrderItems.purchaseOrderId, poId));

      for (const item of poItems) {
        const [existingInv] = await tx
          .select()
          .from(inventory)
          .where(
            and(eq(inventory.productVariantId, item.productVariantId), eq(inventory.warehouseId, 1))
          )
          .limit(1);

        let invId: number;
        if (existingInv) {
          invId = existingInv.id;
          await tx
            .update(inventory)
            .set({ quantity: sql`${inventory.quantity} + ${item.quantity}` })
            .where(eq(inventory.id, existingInv.id));
        } else {
          const [inserted] = await tx.insert(inventory).values({
            productVariantId: item.productVariantId,
            warehouseId: 1,
            quantity: item.quantity,
          });
          invId = (inserted as any).insertId;
        }

        await tx.insert(inventoryLogs).values({
          inventoryId: invId,
          adminId: session.adminId,
          quantityChange: item.quantity,
          reason: 'purchase_order',
          referenceId: po.poNumber,
          notes: `Nhập kho từ đơn PO #${po.poNumber} duyệt qua Telegram Bot`,
        });
      }
    });

    await logBotOperation(session, 'APPROVE_PURCHASE_ORDER_TELEGRAM', 'purchase_orders', poId, {
      poNumber: po.poNumber,
    });

    const text = `
🎉 <b>DUYỆT ĐƠN NHẬP PO #${escapeHtml(po.poNumber)} THÀNH CÔNG!</b>
────────────────
Toàn bộ sản phẩm trong đơn đã được tự động cộng vào tồn kho Kho 1.
Lịch sử nhập kho (Inventory Logs) đã được tạo tự động.
Thao tác bởi: <b>${escapeHtml(session.fullName)}</b>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: '🏭 Xem Danh Sách PO', callback_data: 'cmd_po' }],
        [
          { text: '🔙 Hub Kho Hàng', callback_data: 'cmd_inventory_hub' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    });
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handlePOApprove:', err);
    await sendTelegramResponse(chatId, `❌ Lỗi khi duyệt PO: ${err?.message || 'Có lỗi xảy ra'}`);
  }
}
/**
 * Hủy đơn nhập hàng PO
 */
async function handlePOCancel(chatId: number | string, poId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Hủy đơn nhập hàng PO');
    return;
  }
  if (!hasStaffPermission(session, ['manage_inventory', 'manage:inventory', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_inventory');
    return;
  }

  try {
    const [po] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, poId)).limit(1);
    if (!po) {
      await sendTelegramResponse(chatId, `❌ Không tìm thấy đơn nhập hàng PO #${poId}.`);
      return;
    }

    if (po.status === 'received') {
      await sendTelegramResponse(
        chatId,
        `⚠️ Đơn hàng PO #${poId} đã nhập kho hoàn tất, không thể hủy.`
      );
      return;
    }

    await db.update(purchaseOrders).set({ status: 'cancelled' }).where(eq(purchaseOrders.id, poId));

    await logBotOperation(session, 'CANCEL_PO_TELEGRAM', 'purchase_orders', poId, {
      poNumber: po.poNumber,
      previousStatus: po.status,
    });

    await sendTelegramResponse(
      chatId,
      `✅ <b>ĐÃ HỦY ĐƠN NHẬP HÀNG #${po.id} (PO: ${escapeHtml(po.poNumber)})!</b>\nThao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '📦 Danh Sách Đơn PO', callback_data: 'cmd_po' }],
          [
            { text: '🔙 Menu Kho Hàng', callback_data: 'cmd_inventory_hub' },
            { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
          ],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handlePOCancel:', err);
    await sendTelegramResponse(chatId, `❌ Lỗi khi hủy PO: ${err?.message || 'Có lỗi xảy ra'}`);
  }
}

/**
 * Danh mục sản phẩm (Categories)
 */
async function handleCategories(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem danh mục sản phẩm');
    return;
  }

  try {
    const cats = await db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        isActive: categories.isActive,
      })
      .from(categories)
      .where(isNull(categories.deletedAt))
      .limit(10);

    let listText = '';
    cats.forEach((c, idx) => {
      const st = c.isActive ? '🟢' : '🔴';
      listText += `${idx + 1}. ${st} <b>${escapeHtml(c.name)}</b> (<code>${escapeHtml(c.slug)}</code>)\n`;
    });

    const text = `
📁 <b>[ DANH MỤC SẢN PHẨM HỆ THỐNG ]</b>
────────────────
${listText || 'Chưa có danh mục.'}────────────────
<i>👉 Quản lý cấu trúc cây danh mục tại Web Admin &gt; Danh mục.</i>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: '🔙 Hub Kho Hàng', callback_data: 'cmd_inventory_hub' }],
        [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleCategories:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải danh mục sản phẩm.');
  }
}

/**
 * Quản lý Combo
 */
async function handleCombos(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem danh sách combo');
    return;
  }

  try {
    const comboList = await db
      .select({
        id: combos.id,
        name: combos.name,
        discountType: combos.discountType,
        discountValue: combos.discountValue,
        isActive: combos.isActive,
      })
      .from(combos)
      .where(isNull(combos.deletedAt))
      .limit(6);

    let listText = '';
    const comboButtons: any[] = [];
    comboList.forEach((cb, idx) => {
      const isAct = cb.isActive === 1 || (cb.isActive as any) === true;
      const st = isAct ? '🟢 Bật' : '🔴 Tắt';
      const disc =
        cb.discountType === 'percentage'
          ? `${cb.discountValue}%`
          : `${Number(cb.discountValue).toLocaleString('vi-VN')}₫`;
      listText += `${idx + 1}. <b>${escapeHtml(cb.name)}</b> - Giảm: ${disc} (${st})\n`;
      comboButtons.push([
        {
          text: isAct
            ? `🔴 Tắt Combo #${cb.id} (${escapeHtml(cb.name.slice(0, 16))})`
            : `🟢 Bật Combo #${cb.id} (${escapeHtml(cb.name.slice(0, 16))})`,
          callback_data: `toggle_combo_${cb.id}`,
        },
      ]);
    });

    const text = `
🎁 <b>[ QUẢN LÝ GÓI COMBO KHUYẾN MÃI ]</b>
────────────────
${listText || 'Chưa có combo nào được tạo.'}────────────────
<i>👉 Chạm vào nút bên dưới để Bật / Tắt combo tức thì:</i>
    `.trim();

    comboButtons.push([
      { text: '🔙 Hub Kho Hàng', callback_data: 'cmd_inventory_hub' },
      { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
    ]);

    await sendTelegramResponse(chatId, text, { inline_keyboard: comboButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleCombos:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải danh sách combo.');
  }
}
/**
 * Bật / Tắt gói combo khuyến mãi
 */
async function handleComboToggle(chatId: number | string, comboId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Bật / Tắt combo');
    return;
  }
  if (!hasStaffPermission(session, ['manage_products', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_products');
    return;
  }

  try {
    const [cbItem] = await db.select().from(combos).where(eq(combos.id, comboId)).limit(1);
    if (!cbItem) {
      await sendTelegramResponse(chatId, `❌ Không tìm thấy combo #${comboId}.`);
      return;
    }

    const currentAct = cbItem.isActive === 1 || (cbItem.isActive as any) === true;
    const newActive = currentAct ? 0 : 1;
    await db.update(combos).set({ isActive: newActive }).where(eq(combos.id, comboId));

    await logBotOperation(session, 'TOGGLE_COMBO_TELEGRAM', 'combos', comboId, {
      comboName: cbItem.name,
      newActive,
    });

    const statusMsg = newActive === 1 ? '🟢 ĐÃ BẬT HOẠT ĐỘNG' : '🔴 ĐÃ TẮT COMBO';
    await sendTelegramResponse(
      chatId,
      `✅ <b>${statusMsg}: ${escapeHtml(cbItem.name)}!</b>\nThao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '🎁 Xem Lại Danh Sách Combo', callback_data: 'cmd_combos' }],
          [
            { text: '🔙 Hub Kho Hàng', callback_data: 'cmd_inventory_hub' },
            { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
          ],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleComboToggle:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi đổi trạng thái combo: ${err?.message || 'Có lỗi xảy ra'}`
    );
  }
}

/**
 * Kho hàng & Nhà cung cấp
 */
async function handleWarehousesSuppliers(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem kho hàng & nhà cung cấp');
    return;
  }

  try {
    const whList = await db.select().from(warehouses).where(isNull(warehouses.deletedAt)).limit(4);
    const supList = await db.select().from(suppliers).where(isNull(suppliers.deletedAt)).limit(4);

    let whText = '🏭 <b>KHO HÀNG:</b>\n';
    whList.forEach((w, idx) => {
      whText += `${idx + 1}. <b>${escapeHtml(w.name)}</b>: ${escapeHtml(w.address || 'Hồ Chí Minh')}\n`;
    });

    let supText = '\n🏢 <b>NHÀ CUNG CẤP:</b>\n';
    supList.forEach((s, idx) => {
      supText += `${idx + 1}. <b>${escapeHtml(s.name)}</b> (SĐT: <code>${escapeHtml(s.phone || 'N/A')}</code>)\n`;
    });

    const text = `
🏢 <b>[ HỆ THỐNG KHO &amp; NHÀ CUNG CẤP ]</b>
────────────────
${whText}${supText}────────────────
<i>👉 Chi tiết liên hệ tại Web Admin &gt; Kho hàng &amp; Nhà cung cấp.</i>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: '🔙 Hub Kho Hàng', callback_data: 'cmd_inventory_hub' }],
        [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleWarehousesSuppliers:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải thông tin kho & NCC.');
  }
}

/**
 * 4. Hub Khách Hàng, CSKH & Tương Tác
 */
async function handleCRMHub(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Phân hệ Khách hàng & CSKH');
    return;
  }
  if (
    !hasStaffPermission(session, [
      'manage_users',
      'read:users',
      'manage_products',
      'read:reviews',
      'all',
    ])
  ) {
    await promptPermissionDenied(chatId, session, 'read:users');
    return;
  }

  const [userStats] = await db
    .select({
      totalUsers: sql<number>`COUNT(${users.id})`,
      bannedUsers: sql<number>`SUM(CASE WHEN ${users.isBanned} = 1 THEN 1 ELSE 0 END)`,
    })
    .from(users)
    .where(isNull(users.deletedAt));

  const text = `
👥 <b>[ PHÂN HỆ 4: KHÁCH HÀNG, CSKH &amp; TƯƠNG TÁC ]</b>
────────────────
📊 <b>Thống kê người dùng:</b>
• Tổng khách hàng đăng ký: <b>${userStats?.totalUsers || 0} khách</b>
• Tài khoản bị tạm khóa: <b>${userStats?.bannedUsers || 0} tài khoản</b>
────────────────
<i>👉 Chạm vào các nút bên dưới để điều hành:</i>
  `.trim();

  await sendTelegramResponse(chatId, text, {
    inline_keyboard: [
      [
        { text: '👑 Top 5 Khách VIP', callback_data: 'cmd_users_top' },
        { text: '⭐ Đánh Giá & Duyệt Review', callback_data: 'cmd_reviews' },
      ],
      [
        { text: '💬 Chat CSKH Trực Tuyến', callback_data: 'cmd_support_chats' },
        { text: '🏅 Hạng & Điểm Thưởng', callback_data: 'cmd_loyalty' },
      ],
      [
        { text: '💖 Sản Phẩm Yêu Thích', callback_data: 'view_page_wishlist' },
        { text: '📑 Yêu Cầu Dữ Liệu GDPR', callback_data: 'cmd_data_requests' },
      ],
      [{ text: '🔙 Quay Lại Menu Chính', callback_data: 'cmd_menu' }],
    ],
  });
}

/**
 * Ẩn đánh giá sản phẩm (Hide Review)
 */
async function handleReviewHide(chatId: number | string, reviewId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Ẩn đánh giá khách hàng');
    return;
  }
  if (!hasStaffPermission(session, ['manage_products', 'write:reviews', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_products');
    return;
  }

  try {
    await db
      .update(productReviews)
      .set({ deletedAt: new Date() })
      .where(eq(productReviews.id, reviewId));

    await logBotOperation(session, 'HIDE_REVIEW_TELEGRAM', 'product_reviews', reviewId, {});

    await sendTelegramResponse(
      chatId,
      `✅ <b>ĐÃ ẨN ĐÁNH GIÁ #${reviewId} THÀNH CÔNG!</b>\nĐánh giá đã được gỡ khỏi trang hiển thị sản phẩm.\nThao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '⭐ Xem Lại Đánh Giá', callback_data: 'cmd_reviews' }],
          [
            { text: '🔙 Menu Khách Hàng', callback_data: 'cmd_crm_hub' },
            { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
          ],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleReviewHide:', err);
    await sendTelegramResponse(chatId, `❌ Lỗi khi ẩn review: ${err?.message || 'Có lỗi xảy ra'}`);
  }
}

/**
 * Quản lý phiên Chat CSKH Trực Tuyến
 */
async function handleSupportChats(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem các phiên hỗ trợ trực tuyến');
    return;
  }

  try {
    const chats = await db
      .select({
        id: supportChats.id,
        userId: supportChats.userId,
        guestName: supportChats.guestName,
        guestEmail: supportChats.guestEmail,
        status: supportChats.status,
        lastMessageAt: supportChats.lastMessageAt,
        userFirstName: users.firstName,
        userLastName: users.lastName,
        userEmail: users.email,
        userEmailEncrypted: users.emailEncrypted,
        userIsEncrypted: users.isEncrypted,
        userPhone: users.phone,
        userPhoneEncrypted: users.phoneEncrypted,
      })
      .from(supportChats)
      .leftJoin(users, eq(supportChats.userId, users.id))
      .where(or(eq(supportChats.status, 'waiting'), eq(supportChats.status, 'active')))
      .orderBy(desc(supportChats.lastMessageAt))
      .limit(6);

    if (chats.length === 0) {
      await sendTelegramResponse(
        chatId,
        '💬 <b>Hiện không có phiên hỗ trợ trực tuyến nào đang chờ phản hồi.</b>\n\nKhi khách hàng gửi tin nhắn trên Chatbox website, bot sẽ tự động gửi thông báo trực tiếp kèm nút nhắn tin ngay tại đây!',
        {
          inline_keyboard: [
            [{ text: '🔄 Làm Mới', callback_data: 'cmd_support_chats' }],
            [{ text: '🔙 Hub Khách Hàng', callback_data: 'cmd_crm_hub' }],
            [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
          ],
        }
      );
      return;
    }

    let listText = '';
    const inlineKeyboard: any[] = [];

    chats.forEach((c, idx) => {
      const st = c.status === 'waiting' ? '⏳ Đang chờ tư vấn' : '🟢 Đang hỗ trợ';
      const time = formatVietnamDateTime(c.lastMessageAt);
      const cName =
        [c.userFirstName, c.userLastName].filter(Boolean).join(' ') ||
        c.guestName ||
        'Khách vãng lai';
      listText += `${idx + 1}. Phiên <code>#${c.id}</code> - <b>${escapeHtml(cName)}</b>\n   • ${st} (${time})\n`;

      inlineKeyboard.push([
        { text: `💬 Nhắn #${c.id}`, callback_data: `reply_prompt_${c.id}` },
        { text: `📜 Lịch Sử`, callback_data: `history_chat_${c.id}` },
        { text: `🔒 Đóng`, callback_data: `close_chat_${c.id}` },
      ]);
    });

    listText += `\n👉 <i>Gõ:</i> <code>/reply &lt;ID&gt; &lt;Nội dung&gt;</code> <i>để nhắn trực tiếp cho khách.</i>\n`;

    const text = `
💬 <b>[ PHIÊN HỖ TRỢ CSKH TRỰC TUYẾN ĐANG MỞ ]</b>
────────────────
${listText}────────────────
<i>👉 Bạn có thể bấm nút [💬 Nhắn #ID] bên dưới để phản hồi ngay lập tức cho khách trên Web.</i>
    `.trim();

    inlineKeyboard.push([
      { text: '🔄 Làm Mới', callback_data: 'cmd_support_chats' },
      { text: '🔙 Hub Khách Hàng', callback_data: 'cmd_crm_hub' },
    ]);
    inlineKeyboard.push([{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }]);

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: inlineKeyboard,
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleSupportChats:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải danh sách phiên chat hỗ trợ.');
  }
}

/**
 * Hiển thị hướng dẫn và mẫu phản hồi nhanh cho một phiên chat cụ thể
 */
async function handleSupportReplyPrompt(chatId: number | string, targetChatId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, `Trả lời tin nhắn khách hàng #${targetChatId}`);
    return;
  }

  try {
    const chat = await getSupportChat(targetChatId);
    if (!chat) {
      await sendTelegramResponse(
        chatId,
        `❌ Phiên chat <code>#${targetChatId}</code> không tồn tại hoặc đã bị xóa.`,
        {
          inline_keyboard: [[{ text: '🔙 Danh Sách CSKH', callback_data: 'cmd_support_chats' }]],
        }
      );
      return;
    }

    const customerName =
      [chat.user_first_name, chat.user_last_name].filter(Boolean).join(' ') ||
      chat.guest_name ||
      'Khách vãng lai';
    const emailStr = chat.user_email || (chat.guest_email !== '***' ? chat.guest_email : 'Chưa có');
    const phoneStr = chat.user_phone || 'Chưa có';

    // Lấy 3 tin nhắn gần nhất
    const recentMsgs = await getSupportMessages(targetChatId, { limit: 3 });
    let recentPreview = '';
    if (recentMsgs.length > 0) {
      recentPreview = recentMsgs
        .map((m: any) => {
          const sender = m.senderType === 'admin' ? '👨‍💼 [CSKH]' : '👤 [Khách]';
          return `• ${sender}: <i>"${escapeHtml(m.message || '[Hình ảnh]')}"</i>`;
        })
        .join('\n');
    }

    if (chat.status === 'resolved' || chat.status === 'closed') {
      const statusLabel =
        chat.status === 'resolved' ? 'Đã giải quyết (Resolved)' : 'Đã đóng (Closed)';
      await sendTelegramResponse(
        chatId,
        `⚠️ <b>PHIÊN CHAT #${targetChatId} ĐÃ KẾT THÚC!</b>\n────────────────\nTrạng thái: <b>${statusLabel}</b>\n👤 <b>Khách hàng:</b> <b>${escapeHtml(customerName)}</b>\n📞 <b>SĐT:</b> <code>${escapeHtml(phoneStr)}</code> | 📧 <b>Email:</b> <code>${escapeHtml(emailStr)}</code>\n\n❌ <i>Phiên hỗ trợ này đã được đóng hoàn tất. Không thể gửi thêm tin nhắn phản hồi.</i>`,
        {
          inline_keyboard: [
            [{ text: '📜 Xem Lịch Sử Đầy Đủ', callback_data: `history_chat_${targetChatId}` }],
            [{ text: '🔙 Danh Sách CSKH', callback_data: 'cmd_support_chats' }],
            [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
          ],
        }
      );
      return;
    }

    const text = `
💬 <b>[ TRẢ LỜI KHÁCH HÀNG #${targetChatId} ]</b>
────────────────
👤 <b>Khách hàng:</b> <b>${escapeHtml(customerName)}</b>
📞 <b>SĐT:</b> <code>${escapeHtml(phoneStr)}</code> | 📧 <b>Email:</b> <code>${escapeHtml(emailStr)}</code>
📊 <b>Trạng thái:</b> <b>${chat.status === 'waiting' ? '⏳ Đang chờ tư vấn' : chat.status === 'active' ? '🟢 Đang hỗ trợ' : '🔒 ' + chat.status}</b>
${recentPreview ? `\n<b>Tin nhắn gần nhất:</b>\n${recentPreview}\n` : ''}────────────────
👉 <i>Bạn có thể bấm các nút mẫu bên dưới, Quẹt Trả Lời (Swipe-to-Reply) tin nhắn này, hoặc gõ:</i>
<code>/reply ${targetChatId} &lt;Nội dung bạn muốn nhắn&gt;</code>

<i>Ví dụ mẫu:</i>
<code>/reply ${targetChatId} Chào bạn, TOAN Store có thể hỗ trợ gì cho bạn ạ?</code>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [
          { text: '💬 Mẫu: Chào khách', callback_data: `qreply_${targetChatId}_greeting` },
          { text: '📦 Mẫu: Còn hàng', callback_data: `qreply_${targetChatId}_stock` },
        ],
        [
          { text: '👟 Mẫu: Tư vấn size', callback_data: `qreply_${targetChatId}_size` },
          { text: '🚚 Mẫu: Vận chuyển', callback_data: `qreply_${targetChatId}_shipping` },
        ],
        [
          { text: '📜 Xem Lịch Sử Đầy Đủ', callback_data: `history_chat_${targetChatId}` },
          { text: '🔒 Đóng Phiên Chat', callback_data: `close_chat_${targetChatId}` },
        ],
        [
          { text: '🔙 Danh Sách CSKH', callback_data: 'cmd_support_chats' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleSupportReplyPrompt:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải thông tin phiên chat.');
  }
}

/**
 * Xem lịch sử hội thoại của một phiên chat
 */
async function handleSupportHistory(chatId: number | string, targetChatId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, `Xem lịch sử chat phiên #${targetChatId}`);
    return;
  }

  try {
    const chat = await getSupportChat(targetChatId);
    if (!chat) {
      await sendTelegramResponse(
        chatId,
        `❌ Phiên chat <code>#${targetChatId}</code> không tồn tại.`,
        {
          inline_keyboard: [[{ text: '🔙 Danh Sách CSKH', callback_data: 'cmd_support_chats' }]],
        }
      );
      return;
    }

    const customerName =
      [chat.user_first_name, chat.user_last_name].filter(Boolean).join(' ') ||
      chat.guest_name ||
      'Khách vãng lai';
    const statusMap: Record<string, string> = {
      waiting: '⏳ Đang chờ tư vấn',
      active: '🟢 Đang trò chuyện',
      resolved: '✅ Đã giải quyết',
      closed: '🔒 Đã đóng',
    };
    const statusText = statusMap[chat.status] || chat.status;

    const messages = await getSupportMessages(targetChatId, { limit: 12 });

    let dialogue = '';
    if (messages.length === 0) {
      dialogue = '<i>(Chưa có tin nhắn nào trong phiên này)</i>\n';
    } else {
      dialogue = messages
        .map((m: any) => {
          const sender =
            m.senderType === 'admin'
              ? `👨‍💼 [${escapeHtml(m.sender_first_name || 'CSKH')}]`
              : `👤 [${escapeHtml(customerName)}]`;
          const time = formatVietnamDateTime(m.createdAt);
          return `<b>${sender}</b> <i>(${time})</i>:\n<i>"${escapeHtml(m.message || '[Hình ảnh]')}"</i>`;
        })
        .join('\n\n');
    }

    const text = `
📜 <b>[ LỊCH SỬ CHAT PHIÊN #${targetChatId} ]</b>
────────────────
👤 <b>Khách hàng:</b> <b>${escapeHtml(customerName)}</b>
📊 <b>Trạng thái:</b> <b>${statusText}</b>
────────────────
${dialogue}
────────────────
👉 <i>Gõ:</i> <code>/reply ${targetChatId} &lt;Nội dung&gt;</code> <i>để nhắn tiếp cho khách.</i>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [
          {
            text: `💬 Nhắn Cho Khách #${targetChatId}`,
            callback_data: `reply_prompt_${targetChatId}`,
          },
          { text: '🔄 Làm Mới', callback_data: `history_chat_${targetChatId}` },
        ],
        [
          { text: '🔒 Đóng Phiên Chat', callback_data: `close_chat_${targetChatId}` },
          { text: '🔙 Danh Sách CSKH', callback_data: 'cmd_support_chats' },
        ],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleSupportHistory:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải lịch sử chat.');
  }
}

/**
 * Đóng phiên hỗ trợ CSKH (Chuyển sang resolved)
 */
async function handleSupportClose(chatId: number | string, targetChatId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, `Đóng phiên hỗ trợ #${targetChatId}`);
    return;
  }

  if (!hasStaffPermission(session, ['write:support', 'read:support', 'all'])) {
    await sendTelegramResponse(
      chatId,
      '⛔ <b>Từ chối thao tác!</b>\nBạn không có quyền quản lý hỗ trợ CSKH.'
    );
    return;
  }

  try {
    const chat = await getSupportChat(targetChatId);
    if (!chat) {
      await sendTelegramResponse(
        chatId,
        `❌ Phiên chat <code>#${targetChatId}</code> không tồn tại.`
      );
      return;
    }

    if (chat.status === 'resolved' || chat.status === 'closed') {
      await sendTelegramResponse(
        chatId,
        `ℹ️ Phiên chat <code>#${targetChatId}</code> đã ở trạng thái <b>${chat.status}</b> trước đó rồi.`,
        {
          inline_keyboard: [[{ text: '🔙 Danh Sách CSKH', callback_data: 'cmd_support_chats' }]],
        }
      );
      return;
    }

    await updateChatStatus(targetChatId, 'resolved');

    // Bắn tin nhắn và cập nhật trạng thái qua Redis để khách hàng thấy phiên chat đã kết thúc
    try {
      const redis = getRedis();
      await redis.publish(
        'support-messages',
        JSON.stringify({
          type: 'chat-status-updated',
          id: Date.now(),
          chatId: targetChatId,
          status: 'resolved',
          chatStatus: 'resolved',
          sender_type: 'admin',
          senderType: 'admin',
          message:
            '🔔 Phiên hỗ trợ trực tuyến đã được nhân viên chăm sóc khách hàng đóng. Cảm ơn quý khách đã tin tưởng TOAN Store!',
          is_read: false,
          created_at: new Date().toISOString(),
          sender_first_name: session.fullName || 'CSKH',
          sender_last_name: '',
        })
      );
    } catch (redisErr) {
      console.error('[Telegram Bot] Redis publish error on close chat:', redisErr);
    }

    await logBotOperation(session, 'SUPPORT_RESOLVE_CHAT', 'support_chats', targetChatId, {
      previousStatus: chat.status,
      newStatus: 'resolved',
    });

    await sendTelegramResponse(
      chatId,
      `✅ <b>ĐÃ ĐÓNG PHIÊN HỖ TRỢ #${targetChatId} THÀNH CÔNG!</b>\nPhiên chat đã chuyển sang trạng thái <b>Đã giải quyết (Resolved)</b>.`,
      {
        inline_keyboard: [
          [
            { text: '📜 Xem Lịch Sử', callback_data: `history_chat_${targetChatId}` },
            { text: '🔙 Danh Sách CSKH', callback_data: 'cmd_support_chats' },
          ],
        ],
      }
    );
  } catch (err) {
    console.error('[Telegram Bot] Error in handleSupportClose:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi đóng phiên hỗ trợ.');
  }
}

/**
 * Gửi tin nhắn trả lời trực tiếp cho khách hàng từ Telegram Bot sang Web Chatbox
 */
async function handleSupportReply(
  chatId: number | string,
  targetChatId: number,
  messageText: string
) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, `Trả lời tin nhắn cho khách #${targetChatId}`);
    return;
  }

  if (!hasStaffPermission(session, ['write:support', 'read:support', 'all'])) {
    await sendTelegramResponse(
      chatId,
      '⛔ <b>Từ chối thao tác!</b>\nBạn không có quyền trả lời tin nhắn CSKH.'
    );
    return;
  }

  const cleanText = messageText.trim();
  if (!cleanText) {
    await sendTelegramResponse(chatId, '⚠️ Vui lòng nhập nội dung tin nhắn cần gửi cho khách.');
    return;
  }

  if (cleanText.length > 2000) {
    await sendTelegramResponse(chatId, '⚠️ Tin nhắn vượt quá giới hạn 2.000 ký tự.');
    return;
  }

  try {
    const chat = await getSupportChat(targetChatId);
    if (!chat) {
      await sendTelegramResponse(
        chatId,
        `❌ Phiên chat <code>#${targetChatId}</code> không tồn tại hoặc đã kết thúc.`,
        {
          inline_keyboard: [[{ text: '🔙 Danh Sách CSKH', callback_data: 'cmd_support_chats' }]],
        }
      );
      return;
    }

    // Kiểm tra xem phiên chat đã đóng hoặc đã giải quyết hay chưa
    if (chat.status === 'resolved' || chat.status === 'closed') {
      const statusLabel =
        chat.status === 'resolved' ? 'Đã giải quyết (Resolved)' : 'Đã đóng (Closed)';
      const customerName =
        [chat.user_first_name, chat.user_last_name].filter(Boolean).join(' ') ||
        chat.guest_name ||
        'Khách vãng lai';
      await sendTelegramResponse(
        chatId,
        `⚠️ <b>PHIÊN CHAT #${targetChatId} ĐÃ KẾT THÚC!</b>\n────────────────\nTrạng thái hiện tại: <b>${statusLabel}</b>\n👤 <b>Khách hàng:</b> <b>${escapeHtml(customerName)}</b>\n\n❌ <i>Không thể gửi thêm tin nhắn vào phiên chat đã đóng. Nếu khách hàng cần hỗ trợ mới, vui lòng hướng dẫn khách bắt đầu phiên chat mới trên website.</i>`,
        {
          inline_keyboard: [
            [{ text: '📜 Xem Lịch Sử Chat', callback_data: `history_chat_${targetChatId}` }],
            [{ text: '🔙 Danh Sách CSKH', callback_data: 'cmd_support_chats' }],
          ],
        }
      );
      return;
    }

    // Tạo tin nhắn mới trong Database
    const messageId = await createSupportMessage({
      chatId: targetChatId,
      senderType: 'admin',
      senderId: session.adminId,
      message: cleanText,
    });

    // Đánh dấu các tin nhắn của khách hàng là đã đọc
    await markMessagesAsRead(targetChatId, 'customer');

    // Bắn realtime qua Redis pub/sub để Socket.io truyền tới trình duyệt của khách hàng ngay lập tức
    const redis = getRedis();
    await redis.publish(
      'support-messages',
      JSON.stringify({
        id: messageId,
        chatId: targetChatId,
        sender_type: 'admin',
        senderType: 'admin',
        message: cleanText,
        is_read: false,
        created_at: new Date().toISOString(),
        sender_first_name: session.fullName || 'CSKH TOAN Store',
        sender_last_name: '',
      })
    );

    // Ghi nhật ký quản trị
    await logBotOperation(session, 'SUPPORT_SEND_MESSAGE_TELEGRAM', 'support_chats', targetChatId, {
      messageId,
      messageLength: cleanText.length,
      customerName:
        [chat.user_first_name, chat.user_last_name].filter(Boolean).join(' ') || chat.guest_name,
    });

    const customerName =
      [chat.user_first_name, chat.user_last_name].filter(Boolean).join(' ') ||
      chat.guest_name ||
      'Khách vãng lai';

    const text = `
✅ <b>ĐÃ GỬI TIN NHẮN ĐẾN KHÁCH HÀNG THÀNH CÔNG!</b>
────────────────
💬 <b>Phiên chat:</b> <code>#${targetChatId}</code>
👤 <b>Khách hàng:</b> <b>${escapeHtml(customerName)}</b>
💬 <b>Nội dung vừa gửi:</b>
<i>"${escapeHtml(cleanText)}"</i>
────────────────
👉 <i>Quẹt Trả Lời (Swipe-to-Reply) tin nhắn này hoặc gõ:</i> <code>/reply ${targetChatId} &lt;Nội dung&gt;</code>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [
          { text: '📜 Xem Lịch Sử Chat', callback_data: `history_chat_${targetChatId}` },
          { text: '🔒 Đóng Phiên Chat', callback_data: `close_chat_${targetChatId}` },
        ],
        [
          { text: '🔙 Danh Sách CSKH', callback_data: 'cmd_support_chats' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleSupportReply:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi gửi tin nhắn cho khách hàng.');
  }
}

/**
 * Hạng thành viên & Điểm thưởng Loyalty
 */
async function handleLoyalty(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem thống kê điểm Loyalty');
    return;
  }

  try {
    const tierCounts = await db
      .select({
        tier: users.membershipTier,
        count: sql<number>`COUNT(${users.id})`,
        totalPoints: sql<number>`COALESCE(SUM(${users.availablePoints}), 0)`,
      })
      .from(users)
      .where(isNull(users.deletedAt))
      .groupBy(users.membershipTier);

    const tierMapVi: Record<string, string> = {
      bronze: '🥉 Đồng',
      silver: '🥈 Bạc',
      gold: '🥇 Vàng',
      platinum: '💎 Bạch Kim',
      diamond: '👑 Kim Cương',
    };

    let listText = '';
    let totalMembers = 0;
    let totalPoints = 0;

    tierCounts.forEach((t) => {
      const name = tierMapVi[(t.tier || 'bronze').toLowerCase()] || t.tier;
      const countNum = Number(t.count) || 0;
      const pointsNum = Number(t.totalPoints) || 0;
      totalMembers += countNum;
      totalPoints += pointsNum;
      listText += `• <b>${name}</b>: <b>${countNum.toLocaleString('vi-VN')}</b> khách (${pointsNum.toLocaleString('vi-VN')} pts)\n`;
    });

    const text = `
🏅 <b>[ THỐNG KÊ CHƯƠNG TRÌNH KHÁCH HÀNG THÂN THIẾT ]</b>
────────────────
👥 <b>Tổng thành viên:</b> <b>${totalMembers.toLocaleString('vi-VN')}</b> khách hàng
🪙 <b>Tổng điểm tích lũy:</b> <b>${totalPoints.toLocaleString('vi-VN')}</b> pts
────────────────
${listText || 'Chưa có dữ liệu phân hạng.\n'}────────────────
<i>👉 Gõ /user top hoặc /vip để xem danh sách khách hàng chi tiêu lớn nhất.
💡 Có thể gõ <code>/vip 10</code> để xem Top 10 khách hàng lớn nhất.</i>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: '👑 Top 5 Khách VIP', callback_data: 'cmd_users_top' }],
        [
          { text: '🔙 Hub Khách Hàng', callback_data: 'cmd_crm_hub' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleLoyalty:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải thông tin Loyalty.');
  }
}

/**
 * Yêu cầu quyền dữ liệu GDPR (Data Requests)
 */
async function handleDataRequests(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem yêu cầu dữ liệu cá nhân');
    return;
  }

  try {
    const reqs = await db
      .select({
        id: dataRequests.id,
        userId: dataRequests.userId,
        requestType: dataRequests.requestType,
        status: dataRequests.status,
        createdAt: dataRequests.createdAt,
      })
      .from(dataRequests)
      .where(eq(dataRequests.status, 'pending'))
      .orderBy(desc(dataRequests.createdAt))
      .limit(5);

    if (reqs.length === 0) {
      await sendTelegramResponse(
        chatId,
        '📑 Hiện không có yêu cầu dữ liệu cá nhân (GDPR) nào đang chờ xử lý.',
        {
          inline_keyboard: [
            [{ text: '🔙 Hub Khách Hàng', callback_data: 'cmd_crm_hub' }],
            [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
          ],
        }
      );
      return;
    }

    let listText = '';
    reqs.forEach((r, idx) => {
      const typeStr =
        r.requestType === 'delete' ? 'Xóa tài khoản / Dữ liệu' : 'Xuất dữ liệu cá nhân';
      const time = formatVietnamDateTime(r.createdAt);
      listText += `${idx + 1}. Yêu cầu <code>#${r.id}</code> - Khách #${r.userId}\n   • Loại: <b>${typeStr}</b> (${time})\n`;
    });

    const text = `
📑 <b>[ YÊU CẦU QUYỀN DỮ LIỆU CÁ NHÂN (GDPR) ]</b>
────────────────
${listText}────────────────
<i>👉 Vào Web Admin &gt; Yêu cầu dữ liệu để phê duyệt hoặc từ chối.</i>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: '🔙 Hub Khách Hàng', callback_data: 'cmd_crm_hub' }],
        [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleDataRequests:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải yêu cầu dữ liệu.');
  }
}

/**
 * 5. Hub Marketing, Khuyến Mãi & Bán Hàng
 */
async function handleMarketingHub(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Phân hệ Marketing');
    return;
  }
  if (!hasStaffPermission(session, ['manage_products', 'read:vouchers', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:vouchers');
    return;
  }

  const [activeVouchersCount] = await db
    .select({ count: sql<number>`COUNT(${vouchers.id})` })
    .from(vouchers)
    .where(eq(vouchers.status, 'active'));

  const [flashSaleCount] = await db
    .select({ count: sql<number>`COUNT(${flashSales.id})` })
    .from(flashSales)
    .where(and(eq(flashSales.isActive, 1), isNull(flashSales.deletedAt)));

  const text = `
⚡ <b>[ PHÂN HỆ 5: MARKETING, KHUYẾN MÃI &amp; BÁN HÀNG ]</b>
────────────────
📊 <b>Tình hình chiến dịch:</b>
• Mã Voucher đang mở: <b>${activeVouchersCount?.count || 0} mã</b>
• Flash Sale đang chạy: <b>${flashSaleCount?.count || 0} đợt</b>
────────────────
<i>👉 Chạm vào các nút bên dưới để điều hành:</i>
  `.trim();

  await sendTelegramResponse(chatId, text, {
    inline_keyboard: [
      [
        { text: '🎟️ Quản Lý Voucher', callback_data: 'cmd_vouchers' },
        { text: '⚡ Giờ Vàng Flash Sales', callback_data: 'cmd_flash_sales' },
      ],
      [
        { text: '🎁 Combo Khuyến Mãi', callback_data: 'cmd_combos' },
        { text: '💳 Thẻ Quà Tặng Gift Card', callback_data: 'cmd_gift_cards' },
      ],
      [
        { text: '🖼️ Banner Trang Chủ', callback_data: 'cmd_banners' },
        { text: '🤝 Tiếp Thị Liên Kết', callback_data: 'view_page_referrals' },
      ],
      [{ text: '📧 Email Newsletter Tiếp Thị', callback_data: 'view_page_marketing' }],
      [{ text: '🔙 Quay Lại Menu Chính', callback_data: 'cmd_menu' }],
    ],
  });
}

/**
 * Bật / Tắt Voucher tức thì (Toggle Voucher Status)
 */
async function handleVoucherToggle(chatId: number | string, voucherId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Bật / Tắt mã giảm giá');
    return;
  }
  if (!hasStaffPermission(session, ['manage_products', 'write:vouchers', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_products');
    return;
  }

  try {
    const [v] = await db.select().from(vouchers).where(eq(vouchers.id, voucherId)).limit(1);
    if (!v) {
      await sendTelegramResponse(chatId, `❌ Không tìm thấy mã giảm giá #${voucherId}.`);
      return;
    }

    const newStatus = v.status === 'active' ? 'inactive' : 'active';
    await db.update(vouchers).set({ status: newStatus }).where(eq(vouchers.id, voucherId));

    await logBotOperation(session, 'TOGGLE_VOUCHER_TELEGRAM', 'vouchers', voucherId, {
      code: v.code,
      newStatus,
    });

    const statusMsg = newStatus === 'active' ? '🟢 ĐÃ BẬT HOẠT ĐỘNG' : '🔴 ĐÃ TẮT KÍCH HOẠT';
    await sendTelegramResponse(
      chatId,
      `✅ <b>${statusMsg} MÃ VOUCHER: <code>${escapeHtml(v.code)}</code>!</b>\nThao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '🎟️ Danh Sách Voucher', callback_data: 'cmd_vouchers' }],
          [
            { text: '🔙 Menu Marketing', callback_data: 'cmd_marketing_hub' },
            { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
          ],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleVoucherToggle:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi đổi trạng thái voucher: ${err?.message || 'Có lỗi xảy ra'}`
    );
  }
}

/**
 * Flash Sales giờ vàng
 */
async function handleFlashSales(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem Flash Sales');
    return;
  }

  try {
    const sales = await db
      .select({
        id: flashSales.id,
        name: flashSales.name,
        startTime: flashSales.startTime,
        endTime: flashSales.endTime,
        isActive: flashSales.isActive,
      })
      .from(flashSales)
      .where(isNull(flashSales.deletedAt))
      .orderBy(desc(flashSales.startTime))
      .limit(4);

    if (sales.length === 0) {
      await sendTelegramResponse(
        chatId,
        '⚡ Hiện chưa có chương trình Flash Sale nào được thiết lập.',
        {
          inline_keyboard: [
            [{ text: '🔙 Hub Marketing', callback_data: 'cmd_marketing_hub' }],
            [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
          ],
        }
      );
      return;
    }

    let listText = '';
    const flashButtons: any[] = [];
    sales.forEach((s, idx) => {
      const isAct = s.isActive === 1 || (s.isActive as any) === true;
      const st = isAct ? '🟢 Đang chạy' : '⚪ Chưa bật';
      const start = formatVietnamDateTime(s.startTime);
      const end = formatVietnamDateTime(s.endTime);
      listText += `${idx + 1}. <b>${escapeHtml(s.name)}</b> (${st})\n   • Bắt đầu: ${start}\n   • Kết thúc: ${end}\n`;
      flashButtons.push([
        {
          text: isAct
            ? `🔴 Tắt Flash Sale #${s.id} (${escapeHtml(s.name.slice(0, 15))})`
            : `🟢 Bật Flash Sale #${s.id} (${escapeHtml(s.name.slice(0, 15))})`,
          callback_data: `toggle_flashsale_${s.id}`,
        },
      ]);
    });

    const text = `
⚡ <b>[ CHƯƠNG TRÌNH FLASH SALES GIỜ VÀNG ]</b>
────────────────
${listText}────────────────
<i>👉 Chạm vào nút bên dưới để Bật / Tắt Flash Sale tức thì:</i>
    `.trim();

    flashButtons.push([
      { text: '🔙 Hub Marketing', callback_data: 'cmd_marketing_hub' },
      { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
    ]);

    await sendTelegramResponse(chatId, text, { inline_keyboard: flashButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleFlashSales:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải Flash Sales.');
  }
}
/**
 * Bật / Tắt đợt Flash Sale giờ vàng
 */
async function handleFlashSaleToggle(chatId: number | string, saleId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Bật / Tắt Flash Sale');
    return;
  }
  if (!hasStaffPermission(session, ['manage_products', 'write:vouchers', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_products');
    return;
  }

  try {
    const [sale] = await db.select().from(flashSales).where(eq(flashSales.id, saleId)).limit(1);
    if (!sale) {
      await sendTelegramResponse(chatId, `❌ Không tìm thấy chương trình Flash Sale #${saleId}.`);
      return;
    }

    const currentAct = sale.isActive === 1 || (sale.isActive as any) === true;
    const newActive = currentAct ? 0 : 1;
    await db.update(flashSales).set({ isActive: newActive }).where(eq(flashSales.id, saleId));

    await logBotOperation(session, 'TOGGLE_FLASHSALE_TELEGRAM', 'flash_sales', saleId, {
      saleName: sale.name,
      newActive,
    });

    const statusMsg = newActive === 1 ? '🟢 ĐÃ BẬT HOẠT ĐỘNG' : '🔴 ĐÃ TẮT FLASH SALE';
    await sendTelegramResponse(
      chatId,
      `✅ <b>${statusMsg}: ${escapeHtml(sale.name)}!</b>\nThao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '⚡ Danh Sách Flash Sales', callback_data: 'cmd_flash_sales' }],
          [
            { text: '🔙 Menu Marketing', callback_data: 'cmd_marketing_hub' },
            { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
          ],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleFlashSaleToggle:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi đổi trạng thái Flash Sale: ${err?.message || 'Có lỗi xảy ra'}`
    );
  }
}

/**
 * Quản lý thẻ quà tặng Gift Card (/giftcard hoặc /giftcard list)
 */
async function handleGiftCards(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem thẻ quà tặng Gift Card');
    return;
  }

  try {
    const cards = await db
      .select({
        id: giftCards.id,
        cardNumberLast4: giftCards.cardNumberLast4,
        cardNumberEncrypted: giftCards.cardNumberEncrypted,
        initialBalance: giftCards.initialBalance,
        currentBalance: giftCards.currentBalance,
        status: giftCards.status,
        expiresAt: giftCards.expiresAt,
      })
      .from(giftCards)
      .where(isNull(giftCards.deletedAt))
      .orderBy(desc(giftCards.createdAt))
      .limit(6);

    if (cards.length === 0) {
      await sendTelegramResponse(
        chatId,
        '💳 <b>[ QUẢN LÝ THẺ QUÀ TẶNG GIFT CARDS ]</b>\n────────────────\n<i>Chưa có thẻ quà tặng Gift Card nào được phát hành trong hệ thống.</i>\n\n💡 <b>Gợi ý:</b> Bạn có thể bấm nút bên dưới để phát hành thẻ quà tặng ngay lập tức:',
        {
          inline_keyboard: [
            [
              { text: '➕ Tạo Thẻ 200.000₫', callback_data: 'create_gc_200k' },
              { text: '➕ Tạo Thẻ 500.000₫', callback_data: 'create_gc_500k' },
            ],
            [
              { text: '➕ Tạo Thẻ 1.000.000₫', callback_data: 'create_gc_1m' },
              { text: '➕ Tạo Thẻ 2.000.000₫', callback_data: 'create_gc_2m' },
            ],
            [{ text: '📝 Hướng Dẫn Tự Nhập Mệnh Giá', callback_data: 'cmd_gc_create_prompt' }],
            [
              { text: '🔙 Hub Marketing', callback_data: 'cmd_marketing_hub' },
              { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
            ],
          ],
        }
      );
      return;
    }

    let listText = '';
    const toggleButtons: any[][] = [];

    cards.forEach((gc, idx) => {
      let fullCode = `****-****-****-${gc.cardNumberLast4}`;
      if (gc.cardNumberEncrypted) {
        try {
          const dec = decrypt(gc.cardNumberEncrypted);
          if (dec && dec.length === 16) {
            fullCode = `${dec.slice(0, 4)}-${dec.slice(4, 8)}-${dec.slice(8, 12)}-${dec.slice(12, 16)}`;
          } else if (dec) {
            fullCode = dec;
          }
        } catch {}
      }
      const cur = Number(gc.currentBalance || 0).toLocaleString('vi-VN');
      const ini = Number(gc.initialBalance || 0).toLocaleString('vi-VN');
      const isAct = gc.status === 'active';
      const st = isAct ? '🟢 Sẵn sàng' : '🔴 Khóa';
      const exp = gc.expiresAt ? new Date(gc.expiresAt).toLocaleDateString('vi-VN') : 'Vô thời hạn';
      listText += `${idx + 1}. Thẻ #${gc.id}: <code>${escapeHtml(fullCode)}</code>\n   • Số dư: <b>${cur}₫</b> / Mệnh giá: ${ini}₫\n   • Trạng thái: ${st} | Hạn: ${exp}\n\n`;

      if (idx < 3) {
        toggleButtons.push([
          {
            text: isAct
              ? `🔒 Khóa Thẻ #${gc.id} (...${gc.cardNumberLast4})`
              : `🔓 Mở Thẻ #${gc.id} (...${gc.cardNumberLast4})`,
            callback_data: `toggle_gc_${gc.id}`,
          },
        ]);
      }
    });

    const text = `
💳 <b>[ DANH SÁCH THẺ QUÀ TẶNG GIFT CARDS ]</b>
────────────────
${listText.trim()}
────────────────
💡 <i>Tra cứu chi tiết: <code>/giftcard check &lt;Mã_hoặc_ID&gt;</code></i>
💡 <i>Tạo nhanh bằng lệnh: <code>/giftcard create &lt;Mệnh_giá&gt;</code></i>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        ...toggleButtons,
        [
          { text: '➕ Tạo Thẻ 500.000₫', callback_data: 'create_gc_500k' },
          { text: '➕ Tạo Thẻ 1.000.000₫', callback_data: 'create_gc_1m' },
        ],
        [{ text: '📝 Hướng Dẫn Tạo Thẻ Mới', callback_data: 'cmd_gc_create_prompt' }],
        [
          { text: '🔙 Hub Marketing', callback_data: 'cmd_marketing_hub' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleGiftCards:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải danh sách Gift Cards.');
  }
}

/**
 * Phát hành thẻ quà tặng mới (/giftcard create <mệnh_giá> [mã_16_số] [mã_pin])
 */
async function handleGiftCardCreate(chatId: number | string, rawArgs: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Phát hành thẻ quà tặng Gift Card');
    return;
  }
  if (!hasStaffPermission(session, ['manage_products', 'write:gift_cards', 'all'])) {
    await promptPermissionDenied(chatId, session, 'write:gift_cards');
    return;
  }

  const trimmed = rawArgs.trim();
  if (!trimmed || trimmed === 'create') {
    const text = `
💳 <b>[ PHÁT HÀNH THẺ QUÀ TẶNG GIFT CARD ]</b>
────────────────
💡 <b>Cú pháp phát hành bằng lệnh:</b>
<code>/giftcard create &lt;MỆNH_GIÁ&gt; [MÃ_THẺ_16_SỐ] [MÃ_PIN_4_SỐ]</code>

<i>Ví dụ mẫu:</i>
• <code>/giftcard create 200000</code> (Tự động sinh mã 16 số & PIN 4 số)
• <code>/giftcard create 500k</code> (Phát hành thẻ 500.000₫)
• <code>/giftcard create 1000000 8888999911112222 1234</code>
────────────────
👉 <b>Hoặc bấm chọn ngay mẫu phát hành nhanh bên dưới:</b>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [
          { text: '➕ Thẻ 200.000₫', callback_data: 'create_gc_200k' },
          { text: '➕ Thẻ 500.000₫', callback_data: 'create_gc_500k' },
        ],
        [
          { text: '➕ Thẻ 1.000.000₫', callback_data: 'create_gc_1m' },
          { text: '➕ Thẻ 2.000.000₫', callback_data: 'create_gc_2m' },
        ],
        [
          { text: '💳 Xem Danh Sách Thẻ', callback_data: 'cmd_gift_cards' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    });
    return;
  }

  const parts = trimmed.split(/\s+/);
  let amountStr = parts[0].toLowerCase().replace(/,/g, '').replace(/\./g, '');
  let amount = 0;

  if (amountStr.endsWith('k')) {
    amount = parseFloat(amountStr.replace('k', '')) * 1000;
  } else if (amountStr.endsWith('m') || amountStr.endsWith('tr')) {
    amount = parseFloat(amountStr.replace(/m|tr/, '')) * 1000000;
  } else {
    amount = parseFloat(amountStr);
  }

  if (isNaN(amount) || amount < 10000) {
    await sendTelegramResponse(
      chatId,
      '⚠️ <b>Mệnh giá không hợp lệ!</b>\nMệnh giá tối thiểu là 10.000₫.\n\n<i>Ví dụ: <code>/giftcard create 500000</code> hoặc <code>/giftcard create 500k</code></i>'
    );
    return;
  }

  let rawCardNumber = parts[1] ? parts[1].replace(/\D/g, '') : '';
  if (rawCardNumber && rawCardNumber.length !== 16) {
    await sendTelegramResponse(
      chatId,
      '⚠️ <b>Mã thẻ không hợp lệ!</b> Mã thẻ quà tặng chuẩn phải gồm đúng 16 chữ số.'
    );
    return;
  }
  if (!rawCardNumber) {
    rawCardNumber = '8' + Array.from({ length: 15 }, () => Math.floor(Math.random() * 10)).join('');
  }

  let rawPin = parts[2] ? parts[2].replace(/\D/g, '') : '';
  if (rawPin && rawPin.length !== 4) {
    await sendTelegramResponse(
      chatId,
      '⚠️ <b>Mã PIN không hợp lệ!</b> Mã PIN phải gồm đúng 4 chữ số.'
    );
    return;
  }
  if (!rawPin) {
    rawPin = String(Math.floor(1000 + Math.random() * 9000));
  }

  try {
    const cardNumberHash = hashGiftCard(rawCardNumber);
    const cardNumberLast4 = rawCardNumber.slice(-4);
    const cardNumberEncrypted = encrypt(rawCardNumber);
    const hashedPinEncoded = encrypt(rawPin);
    const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

    let insertedId = 0;
    await db.transaction(async (tx) => {
      const [insertResult] = await tx.insert(giftCards).values({
        cardNumberHash,
        cardNumberLast4,
        cardNumberEncrypted,
        pin: hashedPinEncoded,
        initialBalance: String(amount),
        currentBalance: String(amount),
        status: 'active',
        expiresAt,
      });
      insertedId = (insertResult as any).insertId;

      await tx.insert(giftCardTransactions).values({
        giftCardId: insertedId,
        transactionType: 'purchase',
        amount: String(amount),
        balanceBefore: '0',
        balanceAfter: String(amount),
        description: `Khởi tạo thẻ quà tặng từ Telegram Bot bởi ${session.fullName}`,
      });
    });

    await logBotOperation(session, 'CREATE_GIFT_CARD', 'gift_cards', insertedId, {
      amount,
      cardNumberLast4,
    });

    const displayCode = `${rawCardNumber.slice(0, 4)} ${rawCardNumber.slice(4, 8)} ${rawCardNumber.slice(8, 12)} ${rawCardNumber.slice(12, 16)}`;
    const formattedAmount = Number(amount).toLocaleString('vi-VN');

    const text = `
🎉 <b>ĐÃ PHÁT HÀNH THẺ QUÀ TẶNG THÀNH CÔNG!</b>
────────────────
💳 <b>Số thẻ:</b> <code>${displayCode}</code>
🔐 <b>Mã PIN:</b> <code>${rawPin}</code>
💰 <b>Mệnh giá &amp; Số dư:</b> <b>${formattedAmount}₫</b>
📅 <b>Hạn sử dụng:</b> 12 tháng (${expiresAt.toLocaleDateString('vi-VN')})
🟢 <b>Trạng thái:</b> Đang hoạt động
────────────────
<i>👉 Quản trị viên và khách hàng có thể tra cứu số dư thẻ bất cứ lúc nào!</i>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: `🔒 Khóa Thẻ #${insertedId}`, callback_data: `toggle_gc_${insertedId}` }],
        [{ text: '💳 Xem Danh Sách Thẻ', callback_data: 'cmd_gift_cards' }],
        [
          { text: '🔙 Hub Marketing', callback_data: 'cmd_marketing_hub' },
          { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
        ],
      ],
    });
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleGiftCardCreate:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi phát hành thẻ: ${err?.message || 'Có thể thẻ đã tồn tại'}`
    );
  }
}

/**
 * Tra cứu thẻ quà tặng (/giftcard check <mã_hoặc_id>)
 */
async function handleGiftCardCheck(chatId: number | string, query: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Tra cứu thẻ quà tặng');
    return;
  }

  const clean = query.trim().replace(/[\s-]/g, '');
  if (!clean) {
    await sendTelegramResponse(
      chatId,
      '💡 <b>Cú pháp:</b> <code>/giftcard check &lt;Mã_thẻ_16_số_hoặc_ID&gt;</code>'
    );
    return;
  }

  try {
    let card: any = null;

    if (/^\d{1,6}$/.test(clean)) {
      const [byId] = await db
        .select()
        .from(giftCards)
        .where(and(eq(giftCards.id, Number(clean)), isNull(giftCards.deletedAt)))
        .limit(1);
      if (byId) card = byId;
    }

    if (!card && clean.length === 16) {
      const hashed = hashGiftCard(clean);
      const [byHash] = await db
        .select()
        .from(giftCards)
        .where(and(eq(giftCards.cardNumberHash, hashed), isNull(giftCards.deletedAt)))
        .limit(1);
      if (byHash) card = byHash;
    }

    if (!card) {
      const [byLast4] = await db
        .select()
        .from(giftCards)
        .where(and(eq(giftCards.cardNumberLast4, clean.slice(-4)), isNull(giftCards.deletedAt)))
        .limit(1);
      if (byLast4) card = byLast4;
    }

    if (!card) {
      await sendTelegramResponse(
        chatId,
        `❌ Không tìm thấy thẻ quà tặng khớp với: <code>${escapeHtml(clean)}</code>.`
      );
      return;
    }

    let fullCode = `****-****-****-${card.cardNumberLast4}`;
    if (card.cardNumberEncrypted) {
      try {
        const dec = decrypt(card.cardNumberEncrypted);
        if (dec && dec.length === 16) {
          fullCode = `${dec.slice(0, 4)} ${dec.slice(4, 8)} ${dec.slice(8, 12)} ${dec.slice(12, 16)}`;
        } else if (dec) {
          fullCode = dec;
        }
      } catch {}
    }

    let pinDecrypted = '****';
    if (card.pin) {
      try {
        pinDecrypted = decrypt(card.pin);
      } catch {}
    }

    const cur = Number(card.currentBalance || 0).toLocaleString('vi-VN');
    const ini = Number(card.initialBalance || 0).toLocaleString('vi-VN');
    const isAct = card.status === 'active';
    const stIcon = isAct ? '🟢 Đang hoạt động' : '🔴 Đã khóa';
    const expStr = card.expiresAt
      ? new Date(card.expiresAt).toLocaleDateString('vi-VN')
      : 'Vô thời hạn';

    const text = `
💳 <b>[ CHI TIẾT THẺ QUÀ TẶNG #${card.id} ]</b>
────────────────
• <b>Số thẻ:</b> <code>${escapeHtml(fullCode)}</code>
• <b>Mã PIN:</b> <code>${escapeHtml(pinDecrypted)}</code>
• <b>Số dư hiện tại:</b> <b>${cur}₫</b>
• <b>Mệnh giá ban đầu:</b> ${ini}₫
• <b>Trạng thái:</b> ${stIcon}
• <b>Hạn sử dụng:</b> ${expStr}
• <b>Số lần nhập sai:</b> ${card.failedAttempts || 0}/5 lần
────────────────
    `.trim();

    const toggleText = isAct ? '🔒 Khóa Thẻ Này' : '🔓 Kích Hoạt Lại Thẻ';
    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: toggleText, callback_data: `toggle_gc_${card.id}` }],
        [{ text: '💳 Danh Sách Thẻ', callback_data: 'cmd_gift_cards' }],
        [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleGiftCardCheck:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tra cứu thẻ quà tặng.');
  }
}

/**
 * Khóa / Mở khóa thẻ quà tặng tức thì (Toggle Gift Card Status)
 */
async function handleGiftCardToggle(chatId: number | string, cardId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Khóa / Mở thẻ quà tặng');
    return;
  }
  if (!hasStaffPermission(session, ['manage_products', 'write:gift_cards', 'all'])) {
    await promptPermissionDenied(chatId, session, 'write:gift_cards');
    return;
  }

  try {
    const [gc] = await db.select().from(giftCards).where(eq(giftCards.id, cardId)).limit(1);
    if (!gc) {
      await sendTelegramResponse(chatId, `❌ Không tìm thấy thẻ quà tặng #${cardId}.`);
      return;
    }

    const newStatus = gc.status === 'active' ? 'locked' : 'active';
    await db.update(giftCards).set({ status: newStatus }).where(eq(giftCards.id, cardId));

    await logBotOperation(session, 'TOGGLE_GIFT_CARD_TELEGRAM', 'gift_cards', cardId, {
      cardLast4: gc.cardNumberLast4,
      newStatus,
    });

    const statusMsg = newStatus === 'active' ? '🟢 ĐÃ MỞ KHÓA HOẠT ĐỘNG' : '🔴 ĐÃ KHÓA THẺ AN TOÀN';
    await sendTelegramResponse(
      chatId,
      `✅ <b>${statusMsg} THẺ #${cardId} (Đuôi ...${gc.cardNumberLast4})!</b>\nThao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '💳 Danh Sách Gift Cards', callback_data: 'cmd_gift_cards' }],
          [
            { text: '🔙 Menu Marketing', callback_data: 'cmd_marketing_hub' },
            { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
          ],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleGiftCardToggle:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi đổi trạng thái thẻ: ${err?.message || 'Có lỗi xảy ra'}`
    );
  }
}

/**
 * Banner quảng cáo trang chủ
 */
async function handleBanners(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem Banner chiến dịch');
    return;
  }

  try {
    const bannerList = await db
      .select({
        id: banners.id,
        title: banners.title,
        position: banners.position,
        isActive: banners.isActive,
      })
      .from(banners)
      .where(isNull(banners.deletedAt))
      .limit(6);

    let listText = '';
    const bannerButtons: any[] = [];
    bannerList.forEach((b, idx) => {
      const isAct = b.isActive === 1 || (b.isActive as any) === true;
      const st = isAct ? '🟢 Hiển thị' : '🔴 Tắt';
      listText += `${idx + 1}. <b>${escapeHtml(b.title)}</b> [Vị trí: ${escapeHtml(b.position || 'homepage')}] (${st})\n`;
      bannerButtons.push([
        {
          text: isAct
            ? `🔴 Tắt Banner #${b.id} (${escapeHtml(b.title.slice(0, 16))})`
            : `🟢 Bật Banner #${b.id} (${escapeHtml(b.title.slice(0, 16))})`,
          callback_data: `toggle_banner_${b.id}`,
        },
      ]);
    });

    const text = `
🖼️ <b>[ QUẢN LÝ BANNER &amp; CHIẾN DỊCH ]</b>
────────────────
${listText || 'Chưa có banner nào.'}────────────────
<i>👉 Chạm vào nút bên dưới để Bật / Tắt banner tức thì:</i>
    `.trim();

    bannerButtons.push([
      { text: '🔙 Hub Marketing', callback_data: 'cmd_marketing_hub' },
      { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
    ]);

    await sendTelegramResponse(chatId, text, { inline_keyboard: bannerButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleBanners:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải danh sách Banners.');
  }
}
/**
 * Bật / Tắt hiển thị banner chiến dịch
 */
async function handleBannerToggle(chatId: number | string, bannerId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Bật / Tắt Banner');
    return;
  }
  if (
    !hasStaffPermission(session, ['manage_settings', 'write:settings', 'manage_products', 'all'])
  ) {
    await promptPermissionDenied(chatId, session, 'manage_settings');
    return;
  }

  try {
    const [banner] = await db.select().from(banners).where(eq(banners.id, bannerId)).limit(1);
    if (!banner) {
      await sendTelegramResponse(chatId, `❌ Không tìm thấy banner #${bannerId}.`);
      return;
    }

    const currentAct = banner.isActive === 1 || (banner.isActive as any) === true;
    const newActive = currentAct ? 0 : 1;
    await db.update(banners).set({ isActive: newActive }).where(eq(banners.id, bannerId));

    await logBotOperation(session, 'TOGGLE_BANNER_TELEGRAM', 'banners', bannerId, {
      bannerTitle: banner.title,
      newActive,
    });

    const statusMsg = newActive === 1 ? '🟢 ĐÃ BẬT HIỂN THỊ' : '🔴 ĐÃ TẮT HIỂN THỊ';
    await sendTelegramResponse(
      chatId,
      `✅ <b>${statusMsg} BANNER #${bannerId}: ${escapeHtml(banner.title)}!</b>\nThao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '🖼️ Danh Sách Banners', callback_data: 'cmd_banners' }],
          [
            { text: '🔙 Menu Marketing', callback_data: 'cmd_marketing_hub' },
            { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
          ],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleBannerToggle:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi đổi trạng thái banner: ${err?.message || 'Có lỗi xảy ra'}`
    );
  }
}

/**
 * 6. Hub Nội Dung, Truyền Thông & Giao Diện
 */
async function handleContentHub(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Phân hệ Nội Dung & Truyền Thông');
    return;
  }
  if (
    !hasStaffPermission(session, ['manage_settings', 'read:settings', 'manage_products', 'all'])
  ) {
    await promptPermissionDenied(chatId, session, 'manage_settings');
    return;
  }

  const [newsCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(news);
  const [faqsCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(faqs);
  const [contactsCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(contactMessages);

  const text = `
📰 <b>[ PHÂN HỆ 6: NỘI DUNG, TRUYỀN THÔNG &amp; GIAO DIỆN ]</b>
────────────────
📊 <b>Tình hình xuất bản &amp; nội dung:</b>
• Tin tức &amp; bài viết blog: <b>${newsCount?.count || 0} bài</b>
• Bộ câu hỏi FAQs: <b>${faqsCount?.count || 0} câu hỏi</b>
• Hộp thư phản hồi &amp; liên hệ: <b>${contactsCount?.count || 0} thư</b>
────────────────
<i>👉 Chọn phân hệ bạn muốn điều hành bên dưới:</i>
  `.trim();

  await sendTelegramResponse(chatId, text, {
    inline_keyboard: [
      [
        { text: '📰 Tin Tức & Blog', callback_data: 'view_page_news' },
        { text: '🖼️ Thư Viện Media', callback_data: 'view_page_media' },
      ],
      [
        { text: '📩 Hộp Thư Liên Hệ', callback_data: 'view_page_contact' },
        { text: '❓ Bộ Câu Hỏi FAQs', callback_data: 'view_page_faqs' },
      ],
      [
        { text: '💼 Tuyển Dụng & CV', callback_data: 'view_page_careers' },
        { text: '🧭 Menu Điều Hướng', callback_data: 'view_page_menus' },
      ],
      [{ text: '📄 Trang Tĩnh Website', callback_data: 'view_page_pages' }],
      [{ text: '🔙 Quay Lại Menu Chính', callback_data: 'cmd_menu' }],
    ],
  });
}

/**
 * 7. Hub Quản Trị Hệ Thống, An Ninh & Kỹ Thuật
 */
async function handleSystemHub(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Phân hệ Hệ thống & Bảo mật');
    return;
  }
  if (!hasStaffPermission(session, ['read:settings', 'read:audit_logs', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:settings');
    return;
  }

  const text = `
🛡️ <b>[ PHÂN HỆ 7: QUẢN TRỊ HỆ THỐNG, AN NINH &amp; KỸ THUẬT ]</b>
────────────────
🖥️ <b>Máy chủ:</b> 🟢 Hoạt động ổn định (Node.js &amp; MySQL Docker)
🛡️ <b>Tường lửa IP:</b> Đang bật tính năng chống Brute-force &amp; DDoS
────────────────
<i>👉 Chọn tác vụ quản trị hệ thống bạn muốn thực hiện:</i>
  `.trim();

  await sendTelegramResponse(chatId, text, {
    inline_keyboard: [
      [
        { text: '🖥️ Sức Khỏe Máy Chủ', callback_data: 'cmd_system' },
        { text: '📋 Nhật Ký Kiểm Toán (Audit)', callback_data: 'cmd_audit' },
      ],
      [
        { text: '👥 Nhân Viên & Vai Trò RBAC', callback_data: 'cmd_staff_roles' },
        { text: '🛡️ Tường Lửa & Chặn IP', callback_data: 'cmd_security' },
      ],
      [
        { text: '💾 Sao Lưu CSDL (Backup)', callback_data: 'cmd_backup' },
        { text: '🌐 Tối Ưu SEO & Meta', callback_data: 'view_page_seo' },
      ],
      [
        { text: '🤖 Cấu Hình Bot Telegram', callback_data: 'view_page_telegram' },
        { text: '🔔 Phát Thông Báo Broadcast', callback_data: 'view_page_notifications' },
      ],
      [
        { text: '🧹 Xóa Cache Redis', callback_data: 'cmd_flush_cache_prompt' },
        { text: '🔙 Quay Lại Menu Chính', callback_data: 'cmd_menu' },
      ],
    ],
  });
}

/**
 * Danh sách Nhân viên & Vai trò (Staff & Roles)
 */
async function handleStaffRoles(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem danh sách nhân viên');
    return;
  }
  if (!hasStaffPermission(session, ['manage_staff', 'read:staff', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:staff');
    return;
  }

  try {
    const staffList = await db
      .select({
        id: adminUsers.id,
        fullName: adminUsers.fullName,
        username: adminUsers.username,
        roleName: roles.name,
        isActive: adminUsers.isActive,
        lastLogin: adminUsers.lastLogin,
      })
      .from(adminUsers)
      .leftJoin(roles, eq(adminUsers.roleId, roles.id))
      .where(isNull(adminUsers.deletedAt))
      .limit(8);

    let listText = '';
    staffList.forEach((st, idx) => {
      const activeIcon = st.isActive ? '🟢' : '🔴';
      const roleStr = (st.roleName || 'staff').toUpperCase();
      const lastLoginStr = st.lastLogin ? formatVietnamDateTime(st.lastLogin) : 'Chưa đăng nhập';
      listText += `${idx + 1}. ${activeIcon} <b>${escapeHtml(st.fullName || st.username)}</b> (<code>${escapeHtml(st.username)}</code>)\n   • Vai trò: <b>${escapeHtml(roleStr)}</b> | ĐN gần nhất: ${lastLoginStr}\n`;
    });

    const text = `
👥 <b>[ DANH SÁCH NHÂN SỰ VÀ PHÂN QUYỀN ]</b>
────────────────
${listText}────────────────
<i>👉 Thêm hoặc phân quyền nhân viên tại Web Admin &gt; Nhân viên &amp; Vai trò.</i>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: '🔙 Hub Hệ Thống', callback_data: 'cmd_system_hub' }],
        [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleStaffRoles:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải danh sách nhân viên.');
  }
}

/**
 * An ninh & Danh sách IP bị chặn (Security & IP Blocklist)
 */
async function handleSecurity(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem an ninh hệ thống');
    return;
  }
  if (!hasStaffPermission(session, ['read:settings', 'manage_security', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:settings');
    return;
  }

  try {
    const blocked = await db
      .select({
        id: ipBlocklist.id,
        ipAddress: ipBlocklist.ipAddress,
        reason: ipBlocklist.reason,
        createdAt: ipBlocklist.createdAt,
      })
      .from(ipBlocklist)
      .orderBy(desc(ipBlocklist.createdAt))
      .limit(6);

    let listText = '';
    const unblockButtons: any[] = [];
    let tipText = '';

    if (blocked.length === 0) {
      listText = '✅ <b>Không có IP nào bị chặn!</b> Hệ thống hoạt động an toàn.\n';
      tipText = `<i>💡 Để chủ động chặn 1 IP nghi vấn tấn công:\n• Gõ: <code>/blockip &lt;địa_chỉ_ip&gt; [lý do]</code>\n  Ví dụ: <code>/blockip 113.161.45.22 Spam login</code>\n• Để gỡ chặn: <code>/unblockip &lt;địa_chỉ_ip&gt;</code></i>`;
    } else {
      blocked.forEach((b, idx) => {
        const time = formatVietnamDateTime(b.createdAt);
        listText += `${idx + 1}. <code>${escapeHtml(b.ipAddress)}</code>\n   • Lý do: <i>${escapeHtml(b.reason || 'Spam/Brute-force')}</i> (${time})\n`;
        unblockButtons.push([
          {
            text: `🔓 Gỡ Chặn IP: ${b.ipAddress}`,
            callback_data: `unblock_ip_${b.id}`,
          },
        ]);
      });
      tipText = `<i>👉 Chạm vào nút bên dưới để gỡ chặn IP tức thì.\n💡 Hoặc gõ: <code>/blockip &lt;ip&gt;</code> hoặc <code>/unblockip &lt;ip&gt;</code></i>`;
    }

    const text = `
🛡️ <b>[ TƯỜNG LỬA BẢO MẬT &amp; IP BLOCKLIST ]</b>
────────────────
${listText}────────────────
${tipText}
    `.trim();

    unblockButtons.push([
      { text: '🔙 Hub Hệ Thống', callback_data: 'cmd_system_hub' },
      { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
    ]);

    await sendTelegramResponse(chatId, text, { inline_keyboard: unblockButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleSecurity:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải thông tin bảo mật.');
  }
}

/**
 * Gỡ chặn địa chỉ IP theo ID
 */
async function handleIPUnblock(chatId: number | string, ipId: number) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Gỡ chặn IP');
    return;
  }
  if (!hasStaffPermission(session, ['manage_security', 'manage_settings', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_security');
    return;
  }

  try {
    const [ip] = await db.select().from(ipBlocklist).where(eq(ipBlocklist.id, ipId)).limit(1);
    if (!ip) {
      await sendTelegramResponse(chatId, `❌ Không tìm thấy bản ghi chặn IP #${ipId}.`);
      return;
    }

    await db.delete(ipBlocklist).where(eq(ipBlocklist.id, ipId));

    await logBotOperation(session, 'UNBLOCK_IP_TELEGRAM', 'ip_blocklist', ipId, {
      ipAddress: ip.ipAddress,
    });

    await sendTelegramResponse(
      chatId,
      `✅ <b>ĐÃ GỠ CHẶN THÀNH CÔNG ĐỊA CHỈ IP: <code>${escapeHtml(ip.ipAddress)}</code>!</b>\nThao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '🛡️ Danh Sách IP Bị Chặn', callback_data: 'cmd_security' }],
          [
            { text: '🔙 Hub Hệ Thống', callback_data: 'cmd_system_hub' },
            { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
          ],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleIPUnblock:', err);
    await sendTelegramResponse(chatId, `❌ Lỗi khi gỡ chặn IP: ${err?.message || 'Có lỗi xảy ra'}`);
  }
}

/**
 * Chặn IP thủ công qua lệnh /blockip <ip> [lý do]
 */
async function handleBlockIPCommand(chatId: number | string, input: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Chặn địa chỉ IP');
    return;
  }
  if (!hasStaffPermission(session, ['manage_security', 'manage_settings', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_security');
    return;
  }

  const parts = input.trim().split(/\s+/);
  const ip = parts[0]?.trim();
  const reason = parts.slice(1).join(' ').trim() || 'Chặn thủ công qua Telegram Bot';

  const ipv4Regex =
    /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
  if (!ip || (!ipv4Regex.test(ip) && !ipv6Regex.test(ip))) {
    await sendTelegramResponse(
      chatId,
      `⚠️ <b>Định dạng địa chỉ IP không hợp lệ!</b>\n\n👉 Cú pháp đúng: <code>/blockip &lt;địa_chỉ_ip&gt; [lý do]</code>\nVí dụ: <code>/blockip 113.161.45.22 Quét cổng tấn công</code>`
    );
    return;
  }

  try {
    await IpBlocklistRepository.blockIp(ip, reason, 1440); // Mặc định chặn 24 giờ (1440 phút)

    await logBotOperation(session, 'BLOCK_IP_TELEGRAM', 'ip_blocklist', 0, {
      ipAddress: ip,
      reason,
      durationMinutes: 1440,
    });

    await sendTelegramResponse(
      chatId,
      `🛡️ <b>ĐÃ THÊM VÀO DANH SÁCH CHẶN IP THÀNH CÔNG!</b>\n────────────────\n• Địa chỉ IP: <code>${escapeHtml(ip)}</code>\n• Lý do: <i>${escapeHtml(reason)}</i>\n• Thời hạn: <b>24 giờ</b>\n• Thực hiện bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '🛡️ Xem Danh Sách IP Bị Chặn', callback_data: 'cmd_security' }],
          [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleBlockIPCommand:', err);
    await sendTelegramResponse(chatId, `❌ Lỗi khi chặn IP: ${err?.message || 'Có lỗi xảy ra'}`);
  }
}

/**
 * Gỡ chặn IP bằng địa chỉ qua lệnh /unblockip <ip>
 */
async function handleUnblockIPByAddress(chatId: number | string, input: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Gỡ chặn IP');
    return;
  }
  if (!hasStaffPermission(session, ['manage_security', 'manage_settings', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_security');
    return;
  }

  const ip = input.trim().split(/\s+/)[0]?.trim();
  if (!ip) {
    await sendTelegramResponse(
      chatId,
      `⚠️ <b>Vui lòng cung cấp địa chỉ IP cần gỡ chặn!</b>\n\n👉 Cú pháp: <code>/unblockip &lt;địa_chỉ_ip&gt;</code>\nVí dụ: <code>/unblockip 113.161.45.22</code>`
    );
    return;
  }

  try {
    await IpBlocklistRepository.unblockIp(ip);

    await logBotOperation(session, 'UNBLOCK_IP_TELEGRAM', 'ip_blocklist', 0, {
      ipAddress: ip,
    });

    await sendTelegramResponse(
      chatId,
      `✅ <b>ĐÃ GỠ CHẶN THÀNH CÔNG ĐỊA CHỈ IP: <code>${escapeHtml(ip)}</code>!</b>\nThao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '🛡️ Xem Danh Sách IP', callback_data: 'cmd_security' }],
          [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleUnblockIPByAddress:', err);
    await sendTelegramResponse(chatId, `❌ Lỗi khi gỡ chặn IP: ${err?.message || 'Có lỗi xảy ra'}`);
  }
}

/**
 * Trạng thái sao lưu CSDL (Database Backup)
 */
async function handleBackup(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem trạng thái sao lưu');
    return;
  }
  if (!hasStaffPermission(session, ['read:settings', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:settings');
    return;
  }

  try {
    const tables: any[] = await db.execute(sql`SHOW TABLE STATUS`);
    const totalBytes = (tables[0] as any[]).reduce(
      (sum: number, row: any) =>
        sum + (Number(row.Data_length || 0) + Number(row.Index_length || 0)),
      0
    );
    const dbSizeMB = (totalBytes / (1024 * 1024)).toFixed(2);
    const tableCount = (tables[0] as any[]).length;

    const text = `
💾 <b>[ TRẠNG THÁI DỮ LIỆU &amp; SAO LƯU CSDL ]</b>
────────────────
📊 <b>Tổng số bảng:</b> <b>${tableCount} bảng</b>
💾 <b>Dung lượng CSDL:</b> <b>${dbSizeMB} MB</b>
⏱️ <b>Trạng thái:</b> 🟢 Cơ sở dữ liệu hoạt động bình thường
────────────────
<i>👉 Vào Web Admin &gt; Sao Lưu để tải xuống bản dump .sql hoặc cấu hình sao lưu tự động.</i>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: '🔙 Hub Hệ Thống', callback_data: 'cmd_system_hub' }],
        [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleBackup:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi kiểm tra dữ liệu sao lưu.');
  }
}

/**
 * Xác nhận xóa Cache Redis
 */
async function handleClearCachePrompt(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xóa Cache Redis');
    return;
  }
  if (!hasStaffPermission(session, ['read:settings', 'manage_settings', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_settings');
    return;
  }

  const text = `
⚠️ <b>XÁC NHẬN XÓA TOÀN BỘ CACHE REDIS</b>
────────────────
Hành động này sẽ giải phóng bộ nhớ đệm và làm mới dữ liệu tồn kho, danh mục, cấu hình hệ thống.
Bạn có chắc chắn muốn tiến hành không?
  `.trim();

  await sendTelegramResponse(chatId, text, {
    inline_keyboard: [
      [
        { text: '🗑️ Có, Xóa Cache Ngay', callback_data: 'cmd_flush_cache_do' },
        { text: '❌ Không, Hủy Thao Tác', callback_data: 'cmd_system_hub' },
      ],
    ],
  });
}

/**
 * Thực thi xóa Cache Redis
 */
async function handleClearCacheExecute(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xóa Cache Redis');
    return;
  }
  if (!hasStaffPermission(session, ['read:settings', 'manage_settings', 'all'])) {
    await promptPermissionDenied(chatId, session, 'manage_settings');
    return;
  }

  try {
    const redis = getRedis();
    if (redis) {
      await redis.flushdb();
    }

    await logBotOperation(session, 'FLUSH_REDIS_CACHE_TELEGRAM', 'system', 'redis', {});

    await sendTelegramResponse(
      chatId,
      `✅ <b>ĐÃ XÓA TOÀN BỘ CACHE REDIS THÀNH CÔNG!</b>\nBộ nhớ đệm đã được làm mới hoàn toàn.\nThao tác bởi: <b>${escapeHtml(session.fullName)}</b>`,
      {
        inline_keyboard: [
          [{ text: '🖥️ Sức Khỏe Máy Chủ', callback_data: 'cmd_system' }],
          [
            { text: '🔙 Hub Hệ Thống', callback_data: 'cmd_system_hub' },
            { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
          ],
        ],
      }
    );
  } catch (err: any) {
    console.error('[Telegram Bot] Error in handleClearCacheExecute:', err);
    await sendTelegramResponse(
      chatId,
      `❌ Lỗi khi xóa cache Redis: ${err?.message || 'Có lỗi xảy ra'}`
    );
  }
}

/**
 * Tin tức & Thư liên hệ của khách
 */
async function handleNewsContact(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem tin tức & liên hệ');
    return;
  }

  try {
    const newsList = await db.select({ title: news.title, views: news.views }).from(news).limit(3);
    const contacts = await db
      .select({
        id: contactMessages.id,
        name: contactMessages.name,
        subject: contactMessages.subject,
        status: contactMessages.status,
      })
      .from(contactMessages)
      .limit(4);

    let nText = '📰 <b>BÀI VIẾT TIN TỨC:</b>\n';
    newsList.forEach((n, idx) => {
      nText += `${idx + 1}. <b>${escapeHtml(n.title)}</b> (${n.views || 0} lượt xem)\n`;
    });

    let cText = '\n📩 <b>THƯ LIÊN HỆ GẦN NHẤT:</b>\n';
    const contactButtons: any[] = [];
    contacts.forEach((c, idx) => {
      const isNew = c.status === 'new';
      const st = isNew ? '🔴 Mới' : '🟢 Đã xem';
      cText += `${idx + 1}. <b>${escapeHtml(c.name)}</b>: <i>${escapeHtml(c.subject)}</i> (${st})\n`;
      if (isNew) {
        contactButtons.push([
          {
            text: `✉️ Đã Đọc Thư #${c.id} (${escapeHtml(c.name.slice(0, 15))})`,
            callback_data: `mark_contact_read_${c.id}`,
          },
        ]);
      }
    });

    const text = `
📰 <b>[ TIN TỨC BÀI VIẾT &amp; HỘP THƯ LIÊN HỆ ]</b>
────────────────
${nText}${cText}────────────────
<i>👉 Chạm vào nút bên dưới để đánh dấu đã đọc thư liên hệ:</i>
    `.trim();

    contactButtons.push([
      { text: '🔙 Hub Nội Dung', callback_data: 'cmd_content_hub' },
      { text: '🔙 Menu Chính', callback_data: 'cmd_menu' },
    ]);

    await sendTelegramResponse(chatId, text, { inline_keyboard: contactButtons });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleNewsContact:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải tin tức & liên hệ.');
  }
}

/**
 * Thùng rác dữ liệu đã xóa tạm (Trash)
 */
async function handleTrash(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem thùng rác');
    return;
  }
  if (!hasStaffPermission(session, ['read:settings', 'manage_trash', 'all'])) {
    await promptPermissionDenied(chatId, session, 'read:settings');
    return;
  }

  try {
    const [delProducts] = await db
      .select({ count: sql<number>`COUNT(${products.id})` })
      .from(products)
      .where(isNotNull(products.deletedAt));

    const [delUsers] = await db
      .select({ count: sql<number>`COUNT(${users.id})` })
      .from(users)
      .where(isNotNull(users.deletedAt));

    const [delReviews] = await db
      .select({ count: sql<number>`COUNT(${productReviews.id})` })
      .from(productReviews)
      .where(isNotNull(productReviews.deletedAt));

    const [delOrders] = await db
      .select({ count: sql<number>`COUNT(${orders.id})` })
      .from(orders)
      .where(isNotNull(orders.deletedAt));

    const text = `
🗑️ <b>[ THÙNG RÁC DỮ LIỆU ĐÃ XÓA TẠM ]</b>
────────────────
• Mẫu sản phẩm đã xóa: <b>${delProducts?.count || 0} mục</b>
• Khách hàng đã xóa: <b>${delUsers?.count || 0} mục</b>
• Đánh giá đã ẩn/xóa: <b>${delReviews?.count || 0} mục</b>
• Đơn hàng trong thùng rác: <b>${delOrders?.count || 0} mục</b>
────────────────
<i>👉 Vào Web Admin &gt; Thùng rác để khôi phục hoặc xóa vĩnh viễn.</i>
    `.trim();

    await sendTelegramResponse(chatId, text, {
      inline_keyboard: [
        [{ text: '🔙 Hub Hệ Thống', callback_data: 'cmd_system_hub' }],
        [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
      ],
    });
  } catch (err) {
    console.error('[Telegram Bot] Error in handleTrash:', err);
    await sendTelegramResponse(chatId, '❌ Lỗi khi tải thông tin thùng rác.');
  }
}

// PROMPTS & ALERTS
// ─────────────────────────────────────────────────────────────────────────────

export async function promptLoginRequired(chatId: number | string, featureName: string) {
  const text = `
🔒 <b>YÊU CẦU ĐĂNG NHẬP NHÂN VIÊN</b>
────────────────
Bạn đang truy cập tính năng nhạy cảm:
👉 <b>${featureName}</b>

Để đảm bảo an toàn tuyệt đối cho hệ thống, bạn cần đăng nhập tài khoản nhân viên được cấp quyền.

👉 <b>Bạn có thể gửi tin nhắn đăng nhập theo 2 cách:</b>
• <b>Cách 1:</b> <code>/login &lt;tài_khoản_hoặc_email&gt; &lt;mật_khẩu&gt;</code>
• <b>Cách 2:</b> <code>&lt;tài_khoản_hoặc_email&gt; &lt;mật_khẩu&gt;</code> (gõ thẳng)

<i>Ví dụ mẫu: <code>admin MatKhau@123</code> hoặc <code>/login email@domain.com MatKhau@123</code></i>
────────────────
🔒 <i>Lưu ý: Hệ thống sẽ tự động xóa tin nhắn chứa mật khẩu ngay lập tức để bảo vệ thông tin an toàn tuyệt đối.</i>
  `.trim();

  await sendTelegramResponse(chatId, text, {
    inline_keyboard: [[{ text: 'ℹ️ Xem Hướng Dẫn', callback_data: 'cmd_help' }]],
  });
}

export async function promptPermissionDenied(
  chatId: number | string,
  session: BotStaffSession,
  requiredPerm: string
) {
  const text = `
⛔ <b>TỪ CHỐI TRUY CẬP (KHÔNG ĐỦ QUYỀN)</b>
────────────────
👤 <b>Tài khoản:</b> ${session.fullName} (<code>${session.username}</code>)
🔰 <b>Vai trò hiện tại:</b> <b>${(session.roleName || 'STAFF').toUpperCase()}</b>
🔑 <b>Quyền hạn yêu cầu:</b> <code>${requiredPerm}</code>
────────────────
<i>❌ Bạn không có quyền truy cập hoặc thực hiện thao tác này.
Hành động bị chặn đã được ghi nhận vào Nhật Ký Bảo Mật Web Admin.
Vui lòng liên hệ Super Admin nếu bạn cần cấp thêm quyền hạn.</i>
  `.trim();

  await sendTelegramResponse(chatId, text, getEnterpriseMenuKeyboard(session));

  // Ghi nhật ký bị chặn
  await logBotOperation(session, 'BOT_PERMISSION_DENIED', 'security', requiredPerm, {
    requiredPermission: requiredPerm,
    userRole: session.roleName,
  });
}

function findCategoryBySlug(slug: string): string {
  for (const cat of ADMIN_CATEGORIES) {
    if (cat.pages.some((p) => p.slug === slug)) {
      return cat.id;
    }
  }
  return 'finance';
}

/**
 * Bản đồ toàn diện 47 Phân hệ Admin (Omni Directory)
 */
async function handleOmniDirectory(chatId: number | string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem danh mục 47 phân hệ Admin');
    return;
  }

  const text = `
📚 <b>[ BẢN ĐỒ TOÀN DIỆN 47 PHÂN HỆ QUẢN TRỊ ADMIN WEB ]</b>
────────────────
Hệ thống TOAN Store có tổng cộng <b>47 phân hệ nghiệp vụ</b> được chia làm <b>7 cụm chính</b>.
Bấm vào từng cụm bên dưới để quản trị và điều hành tương tác 100% qua Telegram:

1. 📊 <b>Tài Chính &amp; Báo Cáo (6)</b>: Dashboard, Doanh thu, Phân tích, AI Monitor, Vận chuyển, Cổng thanh toán
2. 🛒 <b>Đơn Hàng &amp; Xử Lý (5)</b>: Đơn hàng, Đổi trả RMA, Hoàn tiền, Tự động hóa, Thùng rác
3. 📦 <b>Sản Phẩm &amp; Kho Bãi (8)</b>: Sản phẩm, Danh mục, Kiểm kho, Đơn nhập PO, NCC, Kho bãi, Chuỗi cửa hàng, Bảng size
4. 👥 <b>Khách Hàng &amp; CSKH (6)</b>: Khách hàng, CSKH Live Chat, Đánh giá, Loyalty, Wishlist, GDPR
5. ⚡ <b>Marketing &amp; Bán Hàng (7)</b>: Voucher, Flash Sales, Combos, Gift Cards, Banners, Tiếp thị liên kết, Newsletter
6. 📰 <b>Nội Dung &amp; Truyền Thông (7)</b>: Tin tức, Media, Hộp thư liên hệ, FAQs, Tuyển dụng, Menu, Trang tĩnh
7. 🛡️ <b>Hệ Thống &amp; Bảo Mật (8)</b>: Nhân viên, Vai trò RBAC, Audit Logs, Tường lửa IP, Sao lưu CSDL, SEO, Telegram, Broadcast
────────────────
💡 <i>Gõ lệnh <code>/admin &lt;tên_phân_hệ&gt;</code> để mở trực tiếp bất kỳ trang nào (Ví dụ: <code>/admin stores</code>, <code>/admin wishlist</code>, <code>/admin faqs</code>).</i>
  `.trim();

  await sendTelegramResponse(chatId, text, {
    inline_keyboard: [
      [
        { text: '📊 1. Tài Chính (6)', callback_data: 'omni_cat_finance' },
        { text: '🛒 2. Đơn Hàng (5)', callback_data: 'omni_cat_orders' },
      ],
      [
        { text: '📦 3. Kho Bãi (8)', callback_data: 'omni_cat_inventory' },
        { text: '👥 4. Khách Hàng (6)', callback_data: 'omni_cat_crm' },
      ],
      [
        { text: '⚡ 5. Marketing (7)', callback_data: 'omni_cat_marketing' },
        { text: '📰 6. Nội Dung (7)', callback_data: 'omni_cat_content' },
      ],
      [{ text: '🛡️ 7. Hệ Thống & Bảo Mật (8)', callback_data: 'omni_cat_system' }],
      [
        { text: '⚡ Điều Hành Nhanh', callback_data: 'cmd_menu' },
        { text: '📊 Dashboard Doanh Thu', callback_data: 'view_page_dashboard' },
      ],
    ],
  });
}

/**
 * Hiển thị danh sách trang trong một nhóm nghiệp vụ với 100% nút bấm tương tác
 */
async function handleOmniCategory(chatId: number | string, categoryId: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem phân hệ Admin');
    return;
  }

  const category = ADMIN_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) {
    await handleOmniDirectory(chatId);
    return;
  }

  let listText = '';
  const pageButtons: any[] = [];

  category.pages.forEach((p, idx) => {
    listText += `${idx + 1}. ${p.icon} <b>${escapeHtml(p.name)}</b>\n   • <i>${escapeHtml(p.description)}</i>\n`;
  });

  // Tạo các nút bấm tương tác 2 cột gọn gàng cho điện thoại
  for (let i = 0; i < category.pages.length; i += 2) {
    const p1 = category.pages[i];
    const p2 = category.pages[i + 1];
    const row = [{ text: `${p1.icon} ${p1.name}`, callback_data: `view_page_${p1.slug}` }];
    if (p2) {
      row.push({ text: `${p2.icon} ${p2.name}`, callback_data: `view_page_${p2.slug}` });
    }
    pageButtons.push(row);
  }

  const text = `
${category.icon} <b>[ ${escapeHtml(category.name.toUpperCase())} ]</b>
────────────────
${listText}────────────────
<i>👉 Chạm vào từng phân hệ bên dưới để xem dữ liệu và điều hành trực tiếp trên Telegram:</i>
  `.trim();

  pageButtons.push([
    { text: '📚 7 Cụm Quản Trị', callback_data: 'cmd_omni_47' },
    { text: '🔙 Menu Lệnh', callback_data: 'cmd_menu' },
  ]);

  await sendTelegramResponse(chatId, text, { inline_keyboard: pageButtons });
}

/**
 * Điều phối quản trị trực tiếp cho 100% 47 phân hệ (Không dùng link web)
 */
async function handleAdminPageView(chatId: number | string, slugOrKeyword: string) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await promptLoginRequired(chatId, 'Xem phân hệ quản trị');
    return;
  }

  const page = findAdminPage(slugOrKeyword);
  if (!page) {
    await sendTelegramResponse(
      chatId,
      `❌ Không tìm thấy phân hệ nào khớp với: <code>${escapeHtml(slugOrKeyword)}</code>.\n\n<i>👉 Gõ <code>/pages</code> để xem danh mục đầy đủ 47 phân hệ điều hành.</i>`,
      {
        inline_keyboard: [
          [{ text: '📚 Xem Danh Mục 47 Phân Hệ', callback_data: 'cmd_omni_47' }],
          [{ text: '🔙 Menu Chính', callback_data: 'cmd_menu' }],
        ],
      }
    );
    return;
  }

  // Kiểm tra phân quyền tập trung theo RBAC (Centralized RBAC Gate)
  if (page.requiredPermissions && page.requiredPermissions.length > 0) {
    if (!hasStaffPermission(session, page.requiredPermissions)) {
      await promptPermissionDenied(chatId, session, page.requiredPermissions[0]);
      return;
    }
  }

  // Điều phối đến Handler tương tác bản địa 100% tương ứng
  switch (page.slug) {
    // 1. Tài Chính & Báo Cáo
    case 'dashboard':
      await handleBaoCao(chatId, 'today');
      break;
    case 'reports':
      await handleReportsAnalytics(chatId, 'reports');
      break;
    case 'analytics':
      await handleReportsAnalytics(chatId, 'analytics');
      break;
    case 'ai-monitor':
      await handleAIMonitor(chatId);
      break;
    case 'shipping':
      await handleShipping(chatId);
      break;
    case 'settings':
      await handlePaymentSettings(chatId);
      break;

    // 2. Đơn Hàng & Xử Lý
    case 'orders':
      await handleOrdersHub(chatId);
      break;
    case 'returns-exchanges':
      await handleRMA(chatId);
      break;
    case 'refunds':
      await handleRefunds(chatId);
      break;
    case 'automation':
      await handleAutomation(chatId);
      break;
    case 'trash':
      await handleTrash(chatId);
      break;

    // 3. Sản Phẩm & Kho Bãi
    case 'products':
      await handleProductsTop(chatId);
      break;
    case 'categories':
      await handleCategories(chatId);
      break;
    case 'inventory':
      await handleInventoryHub(chatId);
      break;
    case 'purchase-orders':
      await handlePurchaseOrders(chatId);
      break;
    case 'suppliers':
    case 'warehouses':
      await handleWarehousesSuppliers(chatId);
      break;
    case 'stores':
      await handleStores(chatId);
      break;
    case 'size-charts':
      await handleSizeCharts(chatId);
      break;

    // 4. Khách Hàng & CSKH
    case 'users':
      await handleUsersTop(chatId);
      break;
    case 'support':
      await handleSupportChats(chatId);
      break;
    case 'reviews':
      await handleReviews(chatId);
      break;
    case 'loyalty':
      await handleLoyalty(chatId);
      break;
    case 'wishlist':
      await handleWishlist(chatId);
      break;
    case 'data-requests':
      await handleDataRequests(chatId);
      break;

    // 5. Marketing & Bán Hàng
    case 'vouchers':
      await handleVouchers(chatId);
      break;
    case 'flash-sales':
      await handleFlashSales(chatId);
      break;
    case 'combos':
      await handleCombos(chatId);
      break;
    case 'gift-cards':
      await handleGiftCards(chatId);
      break;
    case 'banners':
      await handleBanners(chatId);
      break;
    case 'referrals':
      await handleReferrals(chatId);
      break;
    case 'marketing':
      await handleNewsletterMarketing(chatId);
      break;

    // 6. Nội Dung & Giao Diện
    case 'news':
      await handleNewsContent(chatId);
      break;
    case 'media':
      await handleMediaLibrary(chatId);
      break;
    case 'contact':
      await handleContactInbox(chatId);
      break;
    case 'faqs':
      await handleFAQs(chatId);
      break;
    case 'careers':
      await handleCareers(chatId);
      break;
    case 'menus':
      await handleMenus(chatId);
      break;
    case 'pages':
      await handleStaticPages(chatId);
      break;

    // 7. Hệ Thống & Bảo Mật
    case 'staff':
    case 'roles':
      await handleStaffRoles(chatId);
      break;
    case 'audit-logs':
      await handleAuditLogs(chatId);
      break;
    case 'security':
      await handleSecurity(chatId);
      break;
    case 'backup':
      await handleBackup(chatId);
      break;
    case 'seo':
      await handleSEOMonitor(chatId);
      break;
    case 'telegram':
      await handleTelegramSettings(chatId);
      break;
    case 'notifications':
      await handleNotificationsBroadcast(chatId);
      break;

    default:
      await handleMenu(chatId);
      break;
  }
}

/**
 * Trợ lý AI Điều Hành Cửa Hàng (Gemini AI Copilot) hoặc Phản Hồi Menu Thông Minh
 */
async function handleAICopilotOrMenu(
  chatId: number | string,
  userPrompt: string,
  senderName?: string
) {
  const session = await getStaffSession(chatId);
  if (!session) {
    await handleMenu(chatId, senderName);
    return;
  }

  const cleanPrompt = userPrompt.trim();
  // Nếu câu ngắn dưới 4 ký tự hoặc câu lệnh menu thông thường thì hiển thị Menu
  if (cleanPrompt.length < 4 || /^(menu|start|help|chào|hi|hello|bắt đầu)$/i.test(cleanPrompt)) {
    await handleMenu(chatId, senderName);
    return;
  }

  try {
    const today = new Date().toISOString().split('T')[0];

    // Lấy số liệu snapshot thời gian thực của cửa hàng
    const [revRow] = await db
      .select({
        revenue: sql<number>`COALESCE(SUM(CAST(${orders.total} AS DECIMAL(15,2))), 0)`,
        count: sql<number>`COUNT(${orders.id})`,
      })
      .from(orders)
      .where(
        and(sql`DATE(${orders.placedAt}) = ${today}`, sql`${orders.status} NOT IN ('cancelled')`)
      );

    const [pendingRow] = await db
      .select({ count: sql<number>`COUNT(${orders.id})` })
      .from(orders)
      .where(eq(orders.status, 'pending'));

    const [lowStockRow] = await db
      .select({ count: sql<number>`COUNT(${inventory.id})` })
      .from(inventory)
      .where(sql`${inventory.quantity} <= 5`);

    const [waitingChatRow] = await db
      .select({ count: sql<number>`COUNT(${supportChats.id})` })
      .from(supportChats)
      .where(or(eq(supportChats.status, 'waiting'), eq(supportChats.status, 'active')));

    const revFormatted = Number(revRow?.revenue || 0).toLocaleString('vi-VN');
    const orderCount = revRow?.count || 0;
    const pendingCount = pendingRow?.count || 0;
    const lowStockCount = lowStockRow?.count || 0;
    const waitingChats = waitingChatRow?.count || 0;

    const systemContext = `
Bạn là Trợ lý AI Điều hành Doanh nghiệp TOAN Store (Nike Authorized Dealer) trực tiếp trên Telegram.
Người đang trò chuyện là Quản lý/Nhân viên: ${session.fullName} (Vai trò: ${(session.roleName || 'STAFF').toUpperCase()}).

DỮ LIỆU THỜI GIAN THỰC CỦA CỬA HÀNG HÔM NAY (${formatVietnamDateTime()}):
- Doanh thu hôm nay: ${revFormatted}₫ (${orderCount} đơn hàng thành công)
- Đơn hàng chờ duyệt: ${pendingCount} đơn
- Sản phẩm sắp hết kho (<= 5 đôi): ${lowStockCount} sản phẩm
- Phiên chat khách cần hỗ trợ CSKH: ${waitingChats} phiên

DANH SÁCH LỆNH CHUẨN CỦA BOT ĐIỀU HÀNH (Chỉ gợi ý các lệnh có thật sau):
1. Đơn hàng:
   • /order pending hoặc /order (Xem đơn chờ duyệt)
   • /order confirm <Mã_đơn> (Xác nhận đơn)
   • /order <Mã_đơn> hoặc #TS-... (Tra cứu đơn chi tiết)
2. Kho hàng & Sản phẩm:
   • /kho, /kho saphet (Kiểm tra kho, cảnh báo tồn ít)
   • /product top (Top bán chạy)
   • /product <Tên_hoặc_ID> (Tra cứu sản phẩm)
3. Khách hàng & CRM:
   • /user, /user top (Khách VIP)
   • /user <SĐT_hoặc_Email_hoặc_ID> (Tra cứu khách)
4. Khuyến mãi & Marketing:
   • /voucher (Danh sách voucher)
   • /voucher create <MÃ> <GIÁ_TRỊ> [percent|fixed] (Tạo voucher mới)
   • /voucher check <MÃ> (Tra cứu voucher)
   • /giftcard (Danh sách thẻ quà tặng)
   • /giftcard create <Số_tiền> (Tạo thẻ quà tặng mới)
   • /giftcard check <Mã_hoặc_ID> (Tra cứu thẻ quà tặng)
   • /flashsale (Flash Sales đang chạy)
5. CSKH & Tin nhắn:
   • /support, /support waiting (Xem chat khách đang chờ)
6. Quản trị trang Admin:
   • /admin stores, /admin products, /admin vouchers, /admin gift-cards (Mở 47 trang quản trị)
7. Hệ thống:
   • /system (Sức khỏe hệ thống), /backup, /clearcache, /audit

YÊU CẦU TRẢ LỜI:
- Trả lời bằng tiếng Việt, súc tích, thông minh, chuyên nghiệp, tối đa 120-150 từ.
- Dùng emoji sinh động, rõ ràng.
- Gợi ý đúng cú pháp lệnh chuẩn ở trên nếu phù hợp.
- Tuyệt đối không bịa đặt các lệnh không có trong danh sách trên.
`.trim();

    const { getGenAI, DEFAULT_GEMINI_MODEL } = await import('@/lib/ai/gemini');
    const genAI = await getGenAI();
    const model = genAI.getGenerativeModel({ model: DEFAULT_GEMINI_MODEL || 'gemini-3.6-flash' });

    const result = await Promise.race([
      model.generateContent([
        { text: systemContext },
        { text: `Câu hỏi từ nhân viên quản trị: "${cleanPrompt}"` },
      ]),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error('AI timeout')), 8000)),
    ]);

    let aiReply = '';
    if (result && typeof (result as any).response?.text === 'function') {
      aiReply = (result as any).response.text();
    }

    if (aiReply) {
      const keyboard = {
        inline_keyboard: [
          [
            { text: '📊 Doanh Thu', callback_data: 'cmd_baocao' },
            { text: '🛒 Đơn Chờ Duyệt', callback_data: 'cmd_orders_pending' },
          ],
          [
            { text: '📦 Kho Hàng', callback_data: 'cmd_kho' },
            { text: '💬 CSKH Live Chat', callback_data: 'cmd_support_chats' },
          ],
          [{ text: '🎛️ Menu Điều Hành', callback_data: 'cmd_menu' }],
        ],
      };

      await sendTelegramResponse(
        chatId,
        `🤖 <b>[ TRỢ LÝ AI ĐIỀU HÀNH TOAN STORE ]</b>\n────────────────\n${aiReply}\n────────────────\n<i>👉 Chọn nhanh tác vụ bạn muốn xử lý:</i>`,
        keyboard
      );
      return;
    }
  } catch (err: any) {
    console.warn('[Telegram Bot] AI Copilot fallback to Menu:', err?.message || err);
  }

  // Fallback về Menu mặc định nếu AI không khả dụng hoặc lỗi
  await handleMenu(chatId, senderName);
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN ROUTER & DISPATCHER
// ─────────────────────────────────────────────────────────────────────────────

export async function handleTelegramUpdate(update: TelegramUpdate) {
  const config = await getTelegramConfig();

  // 1. Xử lý sự kiện bấm nút Callback Query
  if (update.callback_query) {
    const cb = update.callback_query;
    const chatId = cb.message?.chat.id || cb.from.id;

    // Phản hồi tức thì để gỡ bỏ hiệu ứng xoay loading trên nút bấm (0ms delay)
    answerCallbackQuery(cb.id).catch(() => {});

    // Kiểm tra danh sách Chat ID cho phép (nếu có cấu hình)
    if (config.authorizedChatIds.length > 0 && !config.authorizedChatIds.includes(String(chatId))) {
      await sendTelegramResponse(
        chatId,
        `⛔ <b>Từ chối truy cập!</b>\n` +
          `Chat ID <code>${chatId}</code> của bạn không nằm trong danh sách được cấp phép điều hành.\n\n` +
          `<i>👉 Vui lòng sao chép mã Chat ID trên và gửi cho Quản trị viên để được phê duyệt.</i>`
      );
      return;
    }

    const data = cb.data || '';

    if (data === 'cmd_omni_47' || data === 'cmd_all_pages') {
      await handleOmniDirectory(chatId);
    } else if (data.startsWith('omni_cat_')) {
      const catId = data.replace('omni_cat_', '');
      await handleOmniCategory(chatId, catId);
    } else if (data.startsWith('view_page_')) {
      const pageSlug = data.replace('view_page_', '');
      await handleAdminPageView(chatId, pageSlug);
    } else if (data.startsWith('toggle_store_')) {
      const storeId = Number(data.replace('toggle_store_', ''));
      await handleStoreToggle(chatId, storeId);
    } else if (data.startsWith('size_chart_')) {
      const gender = data.replace('size_chart_', '') as 'men' | 'women' | 'kids';
      await handleSizeCharts(chatId, gender);
    } else if (data.startsWith('mark_contact_read_')) {
      const cId = Number(data.replace('mark_contact_read_', ''));
      await handleContactMarkRead(chatId, cId);
    } else if (data === 'cmd_trigger_auto_scan') {
      await handleTriggerAutoScan(chatId);
    } else if (data === 'cmd_seo_scan') {
      await handleSEOMonitor(chatId);
    } else if (data === 'cmd_prompt_login') {
      await promptLoginRequired(chatId, 'Đăng nhập hệ thống điều hành');
    } else if (data === 'cmd_help' || data === 'cmd_huongdan') {
      await handleHelp(chatId, cb.from.first_name);
    } else if (data === 'cmd_logout') {
      await handleLogoutCommand(chatId);
    } else if (data === 'cmd_whoami') {
      await handleWhoAmI(chatId);
    } else if (data === 'cmd_menu') {
      await handleMenu(chatId, cb.from.first_name);
    } else if (
      data === 'cmd_finance_hub' ||
      data === 'cmd_baocao' ||
      data === 'cmd_revenue_today'
    ) {
      if (data === 'cmd_finance_hub') {
        await handleFinanceHub(chatId);
      } else {
        await handleBaoCao(chatId, 'today');
      }
    } else if (data === 'cmd_revenue_week') {
      await handleBaoCao(chatId, 'week');
    } else if (data === 'cmd_revenue_month') {
      await handleBaoCao(chatId, 'month');
    } else if (data === 'cmd_orders_hub') {
      await handleOrdersHub(chatId);
    } else if (data === 'cmd_inventory_hub') {
      await handleInventoryHub(chatId);
    } else if (data === 'cmd_crm_hub') {
      await handleCRMHub(chatId);
    } else if (data === 'cmd_marketing_hub') {
      await handleMarketingHub(chatId);
    } else if (data === 'cmd_content_hub') {
      await handleContentHub(chatId);
    } else if (data === 'cmd_system_hub') {
      await handleSystemHub(chatId);
    } else if (data === 'cmd_ai_monitor') {
      await handleAIMonitor(chatId);
    } else if (data === 'cmd_shipping') {
      await handleShipping(chatId);
    } else if (data === 'cmd_kho') {
      await handleKho(chatId);
    } else if (data === 'cmd_donmoi') {
      await handleDonMoi(chatId);
    } else if (data === 'cmd_orders_pending') {
      await handleOrdersPending(chatId);
    } else if (data === 'cmd_rma') {
      await handleRMA(chatId);
    } else if (data === 'cmd_po') {
      await handlePurchaseOrders(chatId);
    } else if (data === 'cmd_categories') {
      await handleCategories(chatId);
    } else if (data === 'cmd_combos') {
      await handleCombos(chatId);
    } else if (data === 'cmd_warehouses_suppliers') {
      await handleWarehousesSuppliers(chatId);
    } else if (data === 'cmd_reviews') {
      await handleReviews(chatId);
    } else if (data === 'cmd_support_chats') {
      await handleSupportChats(chatId);
    } else if (data === 'cmd_loyalty') {
      await handleLoyalty(chatId);
    } else if (data === 'cmd_data_requests') {
      await handleDataRequests(chatId);
    } else if (data === 'cmd_vouchers') {
      await handleVouchers(chatId);
    } else if (data === 'cmd_flash_sales') {
      await handleFlashSales(chatId);
    } else if (data === 'cmd_gift_cards') {
      await handleGiftCards(chatId);
    } else if (data === 'cmd_gc_create_prompt') {
      await handleGiftCardCreate(chatId, '');
    } else if (data === 'create_gc_200k') {
      await handleGiftCardCreate(chatId, '200000');
    } else if (data === 'create_gc_500k') {
      await handleGiftCardCreate(chatId, '500000');
    } else if (data === 'create_gc_1m') {
      await handleGiftCardCreate(chatId, '1000000');
    } else if (data === 'create_gc_2m') {
      await handleGiftCardCreate(chatId, '2000000');
    } else if (data === 'create_vc_nike10') {
      await handleVoucherCreate(chatId, 'NIKE10 10 percent 30');
    } else if (data === 'create_vc_nike20') {
      await handleVoucherCreate(chatId, 'NIKE20 20 percent 30');
    } else if (data === 'create_vc_giam50k') {
      await handleVoucherCreate(chatId, 'GIAM50K 50000 fixed 30');
    } else if (data === 'create_vc_giam100k') {
      await handleVoucherCreate(chatId, 'GIAM100K 100000 fixed 30');
    } else if (data.startsWith('toggle_gc_')) {
      const gcId = Number(data.replace('toggle_gc_', ''));
      await handleGiftCardToggle(chatId, gcId);
    } else if (data.startsWith('toggle_flashsale_')) {
      const sId = Number(data.replace('toggle_flashsale_', ''));
      await handleFlashSaleToggle(chatId, sId);
    } else if (data.startsWith('toggle_banner_')) {
      const bId = Number(data.replace('toggle_banner_', ''));
      await handleBannerToggle(chatId, bId);
    } else if (data.startsWith('toggle_combo_')) {
      const cbId = Number(data.replace('toggle_combo_', ''));
      await handleComboToggle(chatId, cbId);
    } else if (data.startsWith('cancel_po_')) {
      const poId = Number(data.replace('cancel_po_', ''));
      await handlePOCancel(chatId, poId);
    } else if (data.startsWith('unblock_ip_')) {
      const ipId = Number(data.replace('unblock_ip_', ''));
      await handleIPUnblock(chatId, ipId);
    } else if (data === 'cmd_banners') {
      await handleBanners(chatId);
    } else if (data === 'cmd_system') {
      await handleSystemHealth(chatId);
    } else if (data === 'cmd_audit') {
      await handleAuditLogs(chatId);
    } else if (data === 'cmd_staff_roles') {
      await handleStaffRoles(chatId);
    } else if (data === 'cmd_security') {
      await handleSecurity(chatId);
    } else if (data === 'cmd_backup') {
      await handleBackup(chatId);
    } else if (data === 'cmd_flush_cache_prompt') {
      await handleClearCachePrompt(chatId);
    } else if (data === 'cmd_flush_cache_do') {
      await handleClearCacheExecute(chatId);
    } else if (data === 'cmd_news_contact') {
      await handleNewsContact(chatId);
    } else if (data === 'cmd_trash') {
      await handleTrash(chatId);
    } else if (data === 'cmd_users_top') {
      await handleUsersTop(chatId);
    } else if (data === 'cmd_products_top') {
      await handleProductsTop(chatId);
    } else if (data.startsWith('confirm_')) {
      const orderNumber = data.replace('confirm_', '');
      await handleOrderConfirm(chatId, orderNumber);
    } else if (data.startsWith('pack_order_')) {
      const orderNumber = data.replace('pack_order_', '');
      await handleOrderPack(chatId, orderNumber);
    } else if (data.startsWith('ship_order_')) {
      const orderNumber = data.replace('ship_order_', '');
      await handleOrderShip(chatId, orderNumber);
    } else if (data.startsWith('deliver_order_')) {
      const orderNumber = data.replace('deliver_order_', '');
      await handleOrderDeliver(chatId, orderNumber);
    } else if (data.startsWith('cancel_prompt_')) {
      const orderNumber = data.replace('cancel_prompt_', '');
      await handleOrderCancelPrompt(chatId, orderNumber);
    } else if (data.startsWith('cancel_order_')) {
      const orderNumber = data.replace('cancel_order_', '');
      await handleOrderCancel(chatId, orderNumber);
    } else if (data.startsWith('view_order_')) {
      const orderNumber = data.replace('view_order_', '');
      await handleDonHang(chatId, orderNumber);
    } else if (data.startsWith('pay_order_')) {
      const orderNumber = data.replace('pay_order_', '');
      await handlePaymentConfirm(chatId, orderNumber);
    } else if (data.startsWith('adj_stock_')) {
      const parts = data.replace('adj_stock_', '').split('_');
      const invId = Number(parts[0]);
      const delta = Number(parts[1]);
      await handleStockAdjust(chatId, invId, delta);
    } else if (data.startsWith('approve_rma_')) {
      const rmaId = data.replace('approve_rma_', '');
      await handleRMAApprove(chatId, rmaId);
    } else if (data.startsWith('reject_rma_')) {
      const rmaId = data.replace('reject_rma_', '');
      await handleRMAReject(chatId, rmaId);
    } else if (data.startsWith('approve_po_')) {
      const poId = Number(data.replace('approve_po_', ''));
      await handlePOApprove(chatId, poId);
    } else if (data.startsWith('toggle_voucher_')) {
      const vId = Number(data.replace('toggle_voucher_', ''));
      await handleVoucherToggle(chatId, vId);
    } else if (data.startsWith('hide_review_')) {
      const rId = Number(data.replace('hide_review_', ''));
      await handleReviewHide(chatId, rId);
    } else if (data.startsWith('view_user_')) {
      const uId = Number(data.replace('view_user_', ''));
      await handleUserView(chatId, uId);
    } else if (data.startsWith('user_orders_')) {
      const uId = Number(data.replace('user_orders_', ''));
      await handleUserOrders(chatId, uId);
    } else if (data.startsWith('toggle_ban_')) {
      const uId = Number(data.replace('toggle_ban_', ''));
      await handleUserToggleBan(chatId, uId);
    } else if (data.startsWith('reply_prompt_')) {
      const targetChatId = Number(data.replace('reply_prompt_', ''));
      await handleSupportReplyPrompt(chatId, targetChatId);
    } else if (data.startsWith('history_chat_')) {
      const targetChatId = Number(data.replace('history_chat_', ''));
      await handleSupportHistory(chatId, targetChatId);
    } else if (data.startsWith('close_chat_')) {
      const targetChatId = Number(data.replace('close_chat_', ''));
      await handleSupportClose(chatId, targetChatId);
    } else if (data.startsWith('qreply_')) {
      const parts = data.replace('qreply_', '').split('_');
      const targetChatId = Number(parts[0]);
      const templateType = parts[1];
      const templates: Record<string, string> = {
        greeting: 'Dạ TOAN Store xin chào bạn! Shop có thể hỗ trợ gì cho bạn hôm nay ạ?',
        stock: 'Dạ sản phẩm bạn đang quan tâm hiện bên mình vẫn còn sẵn hàng tại kho ạ!',
        size: 'Dạ bạn có thể cho shop xin số đo chiều dài bàn chân hoặc size giày bạn hay mang để shop tư vấn chuẩn xác nhất cho bạn nhé!',
        shipping:
          'Dạ đơn hàng của bạn sẽ được đóng gói cẩn thận và bàn giao cho đơn vị vận chuyển trong vòng 24h tới ạ!',
      };
      const templateMsg = templates[templateType];
      if (templateMsg) {
        await handleSupportReply(chatId, targetChatId, templateMsg);
      }
    } else {
      await handleMenu(chatId, cb.from.first_name);
    }
    return;
  }

  // 2. Xử lý tin nhắn văn bản (Message)
  if (update.message && typeof update.message.text === 'string') {
    const msg = update.message;
    const chatId = msg.chat.id;
    const text = update.message.text.trim();

    const lowerText = text.toLowerCase();

    // Cho phép tra cứu nhanh Chat ID công khai (/id, /myid, /chatid, id,...) để nhân viên mới lấy Chat ID gửi cho Admin
    const cleanCmd = lowerText.split('@')[0].trim();
    if (
      cleanCmd === '/id' ||
      cleanCmd === '/myid' ||
      cleanCmd === '/chatid' ||
      cleanCmd === 'id' ||
      cleanCmd === 'myid' ||
      cleanCmd === 'chatid' ||
      cleanCmd === 'lấy id' ||
      cleanCmd === 'xem id' ||
      cleanCmd === 'chat id' ||
      cleanCmd === 'my id'
    ) {
      const session = await getStaffSession(chatId);
      let staffInfo = '';
      if (session) {
        staffInfo = `\n👤 <b>Tài khoản liên kết:</b> ${escapeHtml(session.fullName)} (<code>${escapeHtml(session.email)}</code>)\n🛡️ <b>Vai trò:</b> <b>${escapeHtml(session.roleName.toUpperCase())}</b>`;
      }
      await sendTelegramResponse(
        chatId,
        `🆔 <b>TELEGRAM CHAT ID CỦA BẠN:</b>\n` +
          `────────────────\n` +
          `👉 Mã Chat ID: <code>${chatId}</code> <i>(Chạm vào số để sao chép)</i>\n` +
          `👤 <b>Tên Telegram:</b> ${escapeHtml(msg.from?.first_name || 'Người dùng')}${staffInfo}\n` +
          `────────────────\n` +
          `<i>👉 Vui lòng sao chép mã Chat ID trên và gửi cho Quản trị viên để được phê duyệt quyền truy cập hệ thống.</i>`
      );
      return;
    }

    // Kiểm tra danh sách Chat ID cho phép (nếu có cấu hình)
    if (config.authorizedChatIds.length > 0 && !config.authorizedChatIds.includes(String(chatId))) {
      await sendTelegramResponse(
        chatId,
        `⛔ <b>Từ chối truy cập!</b>\n` +
          `────────────────\n` +
          `Telegram Chat ID của bạn: <code>${chatId}</code> <i>(Chưa được cấp phép)</i>\n\n` +
          `<i>👉 Vui lòng sao chép mã Chat ID trên và gửi cho Quản trị viên để được thêm vào danh sách điều hành.</i>`
      );
      return;
    }
    sendChatAction(chatId, 'typing');

    // ─────────────────────────────────────────────────────────────────────────
    // 0. ƯU TIÊN HÀNG ĐẦU: XÁC MINH OTP 2FA (/otp 458921 hoặc gõ thẳng 458921)
    // ─────────────────────────────────────────────────────────────────────────
    if (lowerText.startsWith('/otp') || /^\d{6}$/.test(text)) {
      const isPending = await hasPendingStaff2FA(chatId);
      if (isPending || lowerText.startsWith('/otp')) {
        await handleOtpCommand(chatId, msg.message_id, text);
        return;
      }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // TÍNH NĂNG ĐỈNH CAO: TỰ ĐỘNG XỬ LÝ QUẸT TRẢ LỜI TIN NHẮN (SWIPE-TO-REPLY)
    // ─────────────────────────────────────────────────────────────────────────
    const replyTo = msg.reply_to_message;
    if (replyTo && typeof replyTo.text === 'string' && !text.startsWith('/')) {
      const parentText = replyTo.text;

      // 1. Quẹt trả lời tin nhắn Live Chat của khách hàng
      const chatMatch =
        parentText.match(/\/reply\s+(\d+)/i) ||
        parentText.match(/(?:Khách Hàng|Phiên Chat|Phiên Hỗ Trợ|Live Chat|Khách|Chat)\s*#(\d+)/i) ||
        parentText.match(/Phiên\s*#(\d+)/i);

      if (chatMatch) {
        const targetChatId = Number(chatMatch[1]);
        await handleSupportReply(chatId, targetChatId, text);
        return;
      }

      // 2. Quẹt trả lời thông báo Đơn hàng (#NK... hoặc TS-...)
      const orderMatch =
        parentText.match(/(?:Mã đơn hàng|Đơn hàng|Xem Đơn|Duyệt Đơn)\s*:?\s*#?([A-Za-z0-9_-]+)/i) ||
        parentText.match(/#([A-Za-z0-9_-]{4,})/i);

      if (orderMatch) {
        const orderNumber = orderMatch[1];
        if (['duyet', 'duyệt', 'ok', 'confirm', 'xac nhan', 'xác nhận'].includes(lowerText)) {
          await handleOrderConfirm(chatId, orderNumber);
          return;
        } else if (['pack', 'dong goi', 'đóng gói'].includes(lowerText)) {
          await handleOrderPack(chatId, orderNumber);
          return;
        } else if (
          ['ship', 'giao', 'giao hang', 'giao hàng', 'xuat kho', 'xuất kho'].includes(lowerText)
        ) {
          await handleOrderShip(chatId, orderNumber);
          return;
        } else if (
          ['da giao', 'đã giao', 'delivered', 'xong', 'thanh cong', 'thành công'].includes(
            lowerText
          )
        ) {
          await handleOrderDeliver(chatId, orderNumber);
          return;
        } else if (['huy', 'hủy', 'cancel'].includes(lowerText)) {
          await handleOrderCancelPrompt(chatId, orderNumber);
          return;
        } else {
          await handleDonHang(chatId, orderNumber);
          return;
        }
      }
    }

    // Lệnh Đăng Nhập (/login, /dangnhap, nút menu)
    if (
      lowerText.startsWith('/login') ||
      lowerText.startsWith('/dangnhap') ||
      text.includes('Đăng Nhập')
    ) {
      await handleLoginCommand(chatId, msg.message_id, text);
      return;
    }

    // Đăng nhập tự do dạng 2 từ: <username|email> <password> (không cần gõ /login)
    if (!text.startsWith('/')) {
      const words = text.trim().split(/\s+/);
      if (words.length === 2) {
        const [idCandidate, passCandidate] = words;
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(idCandidate);
        const isUsername = /^[a-zA-Z0-9_.@-]{2,50}$/.test(idCandidate);
        const isPassLikely = passCandidate.length >= 6;

        const isMenuPhrase = [
          'hệ thống',
          'doanh thu',
          'báo cáo',
          'khách vip',
          'bán chạy',
          'đơn mới',
          'chờ duyệt',
          'đổi trả',
          'kho hàng',
          'thùng rác',
          'nhật ký',
          'bảo mật',
          'hồ sơ',
          'đăng xuất',
          'hướng dẫn',
          'chi nhánh',
          'cửa hàng',
          'phát broadcast',
        ].includes(text.toLowerCase());

        if ((isEmail || isUsername) && isPassLikely && !isMenuPhrase) {
          const currentStaff = await getStaffSession(chatId);
          if (!currentStaff) {
            await handleLoginCommand(chatId, msg.message_id, text);
            return;
          }
        }
      }
    }

    // Lệnh Đăng Xuất
    if (lowerText === '/logout' || text.includes('Đăng Xuất')) {
      await handleLogoutCommand(chatId);
      return;
    }

    // Lệnh Xem Hồ Sơ & Quyền Hạn
    if (lowerText === '/whoami' || lowerText === '/profile' || text.includes('Hồ Sơ Của Tôi')) {
      await handleWhoAmI(chatId);
      return;
    }

    // Lệnh Broadcast Phát Thông Báo Web
    if (
      lowerText.startsWith('/broadcast') ||
      lowerText.startsWith('/thongbao') ||
      text.includes('Phát Broadcast')
    ) {
      const content = text
        .replace(/^\/(broadcast|thongbao)/i, '')
        .replace(/📢\s*Phát Broadcast/i, '')
        .trim();
      if (!content) {
        await handleNotificationsBroadcast(chatId);
      } else {
        await handleBroadcastCommand(chatId, content);
      }
      return;
    }

    // Lệnh Cửa Hàng (Showroom / Chi nhánh)
    if (
      lowerText.startsWith('/store') ||
      lowerText.startsWith('/cuahang') ||
      lowerText.startsWith('/chinhanh') ||
      text.includes('Cửa Hàng') ||
      text.includes('Chi Nhánh')
    ) {
      await handleStores(chatId);
      return;
    }

    // Lệnh Bảng Size
    if (
      lowerText.startsWith('/size') ||
      lowerText.startsWith('/bangsize') ||
      text.includes('Bảng Size')
    ) {
      await handleSizeCharts(chatId);
      return;
    }

    // Lệnh Wishlist / Sản phẩm yêu thích
    if (
      lowerText.startsWith('/wishlist') ||
      lowerText.startsWith('/yeuthich') ||
      text.includes('Yêu Thích')
    ) {
      await handleWishlist(chatId);
      return;
    }

    // Lệnh FAQs / Hỏi đáp
    if (lowerText.startsWith('/faq') || lowerText.startsWith('/hoidap')) {
      await handleFAQs(chatId);
      return;
    }

    // Lệnh Tuyển Dụng
    if (
      lowerText.startsWith('/careers') ||
      lowerText.startsWith('/career') ||
      lowerText.startsWith('/tuyendung')
    ) {
      await handleCareers(chatId);
      return;
    }

    // Lệnh Media / Thư Viện
    if (lowerText.startsWith('/media') || lowerText.startsWith('/thuvien')) {
      await handleMediaLibrary(chatId);
      return;
    }

    // Lệnh Menu Web
    if (lowerText.startsWith('/menus') || lowerText.startsWith('/menuweb')) {
      await handleMenus(chatId);
      return;
    }

    // Lệnh Trang Tĩnh
    if (lowerText.startsWith('/staticpages') || lowerText.startsWith('/trangtinh')) {
      await handleStaticPages(chatId);
      return;
    }

    // Lệnh SEO
    if (lowerText.startsWith('/seo')) {
      await handleSEOMonitor(chatId);
      return;
    }

    // Lệnh Hoàn Tiền
    if (
      lowerText.startsWith('/refunds') ||
      lowerText.startsWith('/refund') ||
      lowerText.startsWith('/hoantien')
    ) {
      await handleRefunds(chatId);
      return;
    }

    // Lệnh Tự Động Hóa
    if (lowerText.startsWith('/automation') || lowerText.startsWith('/tudonghoa')) {
      await handleAutomation(chatId);
      return;
    }

    // Lệnh Cổng Thanh Toán & Cài Đặt
    if (lowerText.startsWith('/settings') || lowerText.startsWith('/thanhtoan')) {
      await handlePaymentSettings(chatId);
      return;
    }

    // Lệnh Cấu Hình Telegram Bot
    if (lowerText.startsWith('/telegram') || lowerText.startsWith('/botconfig')) {
      await handleTelegramSettings(chatId);
      return;
    }

    // Lệnh Thông Báo
    if (lowerText.startsWith('/notifications') || lowerText.startsWith('/thongbaoweb')) {
      await handleNotificationsBroadcast(chatId);
      return;
    }

    // Lệnh Analytics / Phân Tích Chuyên Sâu
    if (lowerText.startsWith('/analytics') || lowerText.startsWith('/phantich')) {
      await handleReportsAnalytics(chatId, 'analytics');
      return;
    }

    // Lệnh Tiếp Thị Liên Kết / Referrals
    if (lowerText.startsWith('/referral') || lowerText.startsWith('/affiliate')) {
      await handleReferrals(chatId);
      return;
    }

    // Lệnh xem toàn bộ 47 phân hệ Admin
    if (
      lowerText === '/pages' ||
      lowerText === '/danhmuc' ||
      lowerText === '/47' ||
      text.includes('47 Phân Hệ') ||
      text.includes('Bản Đồ')
    ) {
      await handleOmniDirectory(chatId);
      return;
    }

    // Lệnh tra cứu trực tiếp phân hệ Admin (/admin <slug>)
    if (lowerText.startsWith('/admin')) {
      const sub = text.replace(/^\/admin/i, '').trim();
      if (!sub) {
        await handleOmniDirectory(chatId);
      } else {
        await handleAdminPageView(chatId, sub);
      }
      return;
    }

    // Lệnh Hướng Dẫn (/help, /huongdan, /guide, nút bàn phím "ℹ️ Hướng Dẫn")
    if (
      lowerText.startsWith('/help') ||
      lowerText.startsWith('/huongdan') ||
      lowerText.startsWith('/guide') ||
      text.includes('Hướng Dẫn')
    ) {
      await handleHelp(chatId, msg.from?.first_name);
      return;
    }

    // Lệnh Menu / Start
    if (
      text.includes('Menu Lệnh') ||
      lowerText.startsWith('/start') ||
      lowerText.startsWith('/menu')
    ) {
      await handleMenu(chatId, msg.from?.first_name);
      return;
    }

    // Lệnh Doanh Thu / Báo Cáo
    if (
      text.includes('Doanh Thu') ||
      lowerText.startsWith('/baocao') ||
      lowerText.startsWith('/doanhthu')
    ) {
      if (lowerText.includes('tuan') || lowerText.includes('tuần') || lowerText.includes('week')) {
        await handleBaoCao(chatId, 'week');
      } else if (
        lowerText.includes('thang') ||
        lowerText.includes('tháng') ||
        lowerText.includes('month')
      ) {
        await handleBaoCao(chatId, 'month');
      } else {
        await handleBaoCao(chatId, 'today');
      }
      return;
    }

    // Lệnh AI Monitor
    if (lowerText.startsWith('/ai') || text.includes('AI Monitor') || text.includes('Gian Lận')) {
      await handleAIMonitor(chatId);
      return;
    }

    // Lệnh Vận Chuyển / Shipping
    if (
      lowerText.startsWith('/shipping') ||
      lowerText.startsWith('/vanchuyen') ||
      text.includes('Vận Chuyển')
    ) {
      await handleShipping(chatId);
      return;
    }

    // Lệnh Kho Hàng
    if (text.includes('Kho Hàng') || lowerText.startsWith('/kho')) {
      await handleKho(chatId);
      return;
    }

    // Lệnh Đơn Hàng Mới
    if (text.includes('5 Đơn Mới')) {
      await handleDonMoi(chatId);
      return;
    }

    // Lệnh Đơn Chờ Duyệt
    if (text.includes('Chờ Duyệt')) {
      await handleOrdersPending(chatId);
      return;
    }

    // Lệnh Đổi Trả RMA
    if (
      text.includes('Đổi Trả RMA') ||
      lowerText.startsWith('/rma') ||
      lowerText.startsWith('/doitra')
    ) {
      await handleRMA(chatId);
      return;
    }

    // Lệnh Đơn Nhập PO
    if (
      text.includes('Đơn Nhập PO') ||
      lowerText.startsWith('/po') ||
      lowerText.startsWith('/nhaphang')
    ) {
      await handlePurchaseOrders(chatId);
      return;
    }

    // Lệnh Danh Mục
    if (lowerText.startsWith('/categories') || lowerText.startsWith('/danhmuc')) {
      await handleCategories(chatId);
      return;
    }

    // Lệnh Combo
    if (lowerText.startsWith('/combo') || lowerText.startsWith('/combos')) {
      await handleCombos(chatId);
      return;
    }

    // Lệnh NCC / Kho
    if (
      lowerText.startsWith('/suppliers') ||
      lowerText.startsWith('/ncc') ||
      lowerText.startsWith('/warehouses')
    ) {
      await handleWarehousesSuppliers(chatId);
      return;
    }

    // Lệnh Đánh Giá Khách Hàng
    if (
      text.includes('Đánh Giá') ||
      lowerText.startsWith('/reviews') ||
      lowerText.startsWith('/danhgia')
    ) {
      await handleReviews(chatId);
      return;
    }

    // Lệnh /reply hoặc /rep <chatId> <tin nhắn>
    if (lowerText.startsWith('/reply') || lowerText.startsWith('/rep')) {
      const match = text.match(/^\/(reply|rep)\s+(\d+)\s+([\s\S]+)$/i);
      if (match) {
        const targetChatId = Number(match[2]);
        const replyMsg = match[3];
        await handleSupportReply(chatId, targetChatId, replyMsg);
        return;
      }
      const targetMatch = text.match(/^\/(reply|rep)\s+(\d+)$/i);
      if (targetMatch) {
        await handleSupportReplyPrompt(chatId, Number(targetMatch[2]));
        return;
      }
      await sendTelegramResponse(
        chatId,
        '💡 <b>Cú pháp trả lời tin nhắn Live Chat:</b>\n<code>/reply &lt;ID_Phiên&gt; &lt;Nội dung trả lời&gt;</code>\n\n<i>Ví dụ:</i>\n<code>/reply 1 Chào bạn, TOAN Store có thể hỗ trợ gì cho bạn ạ?</code>'
      );
      return;
    }

    // Lệnh /chat <chatId> (Xem lịch sử chat)
    if (lowerText.startsWith('/chat')) {
      const match = text.match(/^\/chat\s+(\d+)$/i);
      if (match) {
        await handleSupportHistory(chatId, Number(match[1]));
        return;
      }
      await handleSupportChats(chatId);
      return;
    }

    // Lệnh /closechat <chatId> (Đóng phiên chat)
    if (lowerText.startsWith('/closechat') || lowerText.startsWith('/dongchat')) {
      const match = text.match(/^\/(closechat|dongchat)\s+(\d+)$/i);
      if (match) {
        await handleSupportClose(chatId, Number(match[2]));
        return;
      }
      await sendTelegramResponse(
        chatId,
        '💡 <b>Cú pháp đóng phiên chat:</b>\n<code>/closechat &lt;ID_Phiên&gt;</code>\n\n<i>Ví dụ:</i>\n<code>/closechat 1</code>'
      );
      return;
    }

    // Lệnh CSKH / Hỗ trợ /support hoặc /cskh
    if (
      lowerText.startsWith('/support') ||
      lowerText.startsWith('/cskh') ||
      text.includes('CSKH')
    ) {
      const match = text.match(/^\/(support|cskh)\s+(\d+)\s+([\s\S]+)$/i);
      if (match) {
        const targetChatId = Number(match[2]);
        const replyMsg = match[3];
        await handleSupportReply(chatId, targetChatId, replyMsg);
        return;
      }
      const targetMatch = text.match(/^\/(support|cskh)\s+(\d+)$/i);
      if (targetMatch) {
        await handleSupportReplyPrompt(chatId, Number(targetMatch[2]));
        return;
      }
      await handleSupportChats(chatId);
      return;
    }

    // Lệnh Điểm Loyalty
    if (lowerText.startsWith('/loyalty') || lowerText.startsWith('/diemthuong')) {
      await handleLoyalty(chatId);
      return;
    }

    // Lệnh GDPR Data Requests
    if (lowerText.startsWith('/datarequests') || lowerText.startsWith('/gdpr')) {
      await handleDataRequests(chatId);
      return;
    }

    // Lệnh Sức Khỏe Hệ Thống
    if (
      text.includes('Hệ Thống') ||
      lowerText.startsWith('/system') ||
      lowerText.startsWith('/hethong')
    ) {
      await handleSystemHealth(chatId);
      return;
    }

    // Lệnh Khách VIP
    if (text.includes('Khách VIP') || lowerText === '/vip') {
      await handleUsersTop(chatId);
      return;
    }

    // Lệnh Top Bán Chạy
    if (text.includes('Top Bán Chạy') || lowerText.startsWith('/banchay')) {
      await handleProductsTop(chatId);
      return;
    }

    // Lệnh Voucher & Khuyến Mãi
    if (lowerText.startsWith('/voucher') || lowerText.startsWith('/khuyenmai')) {
      const sub = text.replace(/^\/(voucher|khuyenmai)/i, '').trim();
      if (!sub || sub === 'list') {
        await handleVouchers(chatId);
      } else if (sub.startsWith('create')) {
        const args = sub.replace(/^create/i, '').trim();
        await handleVoucherCreate(chatId, args);
      } else if (sub.startsWith('check')) {
        const args = sub.replace(/^check/i, '').trim();
        await handleVoucherCheck(chatId, args);
      } else if (sub.startsWith('toggle')) {
        const vId = parseInt(sub.replace(/^toggle/i, '').trim());
        if (!isNaN(vId)) await handleVoucherToggle(chatId, vId);
        else await handleVouchers(chatId);
      } else {
        await handleVoucherCheck(chatId, sub);
      }
      return;
    }

    if (text.includes('Voucher') && !text.startsWith('/')) {
      await handleVouchers(chatId);
      return;
    }

    // Lệnh Flash Sale
    if (lowerText.startsWith('/flashsale') || lowerText.startsWith('/flashsales')) {
      await handleFlashSales(chatId);
      return;
    }

    // Lệnh Thẻ Quà Tặng Gift Card
    if (lowerText.startsWith('/giftcard') || lowerText.startsWith('/giftcards')) {
      const sub = text.replace(/^\/(giftcard|giftcards)/i, '').trim();
      if (!sub || sub === 'list') {
        await handleGiftCards(chatId);
      } else if (sub.startsWith('create')) {
        const args = sub.replace(/^create/i, '').trim();
        await handleGiftCardCreate(chatId, args);
      } else if (sub.startsWith('check')) {
        const args = sub.replace(/^check/i, '').trim();
        await handleGiftCardCheck(chatId, args);
      } else if (sub.startsWith('toggle')) {
        const gcId = parseInt(sub.replace(/^toggle/i, '').trim());
        if (!isNaN(gcId)) await handleGiftCardToggle(chatId, gcId);
        else await handleGiftCards(chatId);
      } else if (/^\d+/.test(sub)) {
        await handleGiftCardCreate(chatId, sub);
      } else {
        await handleGiftCardCheck(chatId, sub);
      }
      return;
    }

    if (text.includes('Gift Card') && !text.startsWith('/')) {
      await handleGiftCards(chatId);
      return;
    }

    // Lệnh Banner
    if (lowerText.startsWith('/banner') || lowerText.startsWith('/banners')) {
      await handleBanners(chatId);
      return;
    }

    // Lệnh Nhân Viên & Vai Trò
    if (
      lowerText.startsWith('/staff') ||
      lowerText.startsWith('/nhanvien') ||
      lowerText.startsWith('/roles')
    ) {
      await handleStaffRoles(chatId);
      return;
    }

    // Lệnh Bảo Mật / IP Blocklist
    if (lowerText.startsWith('/security') || lowerText.startsWith('/baomat')) {
      await handleSecurity(chatId);
      return;
    }

    // Lệnh Backup Sao Lưu
    if (lowerText.startsWith('/backup') || lowerText.startsWith('/saoluu')) {
      await handleBackup(chatId);
      return;
    }

    // Lệnh Xóa Cache
    if (lowerText.startsWith('/clearcache') || lowerText.startsWith('/xoacache')) {
      await handleClearCachePrompt(chatId);
      return;
    }

    // Lệnh Tin Tức & Liên Hệ
    if (
      lowerText.startsWith('/news') ||
      lowerText.startsWith('/tintuc') ||
      lowerText.startsWith('/contact') ||
      lowerText.startsWith('/lienhe')
    ) {
      await handleNewsContact(chatId);
      return;
    }

    // Lệnh Thùng Rác
    if (lowerText.startsWith('/trash') || lowerText.startsWith('/thungrac')) {
      await handleTrash(chatId);
      return;
    }

    // Lệnh Audit Log
    if (
      text.includes('Audit') ||
      lowerText.startsWith('/audit') ||
      lowerText.startsWith('/nhatky')
    ) {
      await handleAuditLogs(chatId);
      return;
    }

    // Lệnh Tường lửa & Chặn / Gỡ chặn IP
    if (lowerText.startsWith('/blockip') || lowerText.startsWith('/chanip')) {
      const sub = text.replace(/^\/(blockip|chanip)/i, '').trim();
      await handleBlockIPCommand(chatId, sub);
      return;
    }
    if (lowerText.startsWith('/unblockip') || lowerText.startsWith('/gochanip')) {
      const sub = text.replace(/^\/(unblockip|gochanip)/i, '').trim();
      await handleUnblockIPByAddress(chatId, sub);
      return;
    }
    if (lowerText === '/security' || lowerText === '/firewall' || lowerText === '/tuonglua') {
      await handleSecurity(chatId);
      return;
    }

    // Lệnh Top VIP
    if (lowerText.startsWith('/vip') || lowerText.startsWith('/topvip')) {
      const sub = text.replace(/^\/(vip|topvip)/i, '').trim();
      const limitNum = sub && /^\d+$/.test(sub) ? parseInt(sub, 10) : 5;
      await handleUsersTop(chatId, limitNum);
      return;
    }

    // Lệnh /order <params>
    if (lowerText.startsWith('/order') || lowerText.startsWith('/donhang')) {
      const sub = text.replace(/^\/(order|donhang)/i, '').trim();
      if (sub === 'pending' || sub === 'cho') {
        await handleOrdersPending(chatId);
      } else if (sub.startsWith('confirm')) {
        const orderNum = sub.replace(/^confirm/i, '').trim();
        await handleOrderConfirm(chatId, orderNum);
      } else if (!sub || sub === 'list') {
        await handleDonMoi(chatId);
      } else {
        await handleDonHang(chatId, sub);
      }
      return;
    }

    // Lệnh /user <params>
    if (lowerText.startsWith('/user') || lowerText.startsWith('/khachhang')) {
      const sub = text.replace(/^\/(user|khachhang)/i, '').trim();
      if (!sub || sub.startsWith('top') || sub.startsWith('vip')) {
        const numPart = sub.replace(/^(top|vip)/i, '').trim();
        const limitNum = numPart && /^\d+$/.test(numPart) ? parseInt(numPart, 10) : 5;
        await handleUsersTop(chatId, limitNum);
      } else {
        await handleUserLookup(chatId, sub);
      }
      return;
    }

    // Lệnh /product <params>
    if (lowerText.startsWith('/product') || lowerText.startsWith('/sanpham')) {
      const sub = text.replace(/^\/(product|sanpham)/i, '').trim();
      if (!sub || sub === 'top') {
        await handleProductsTop(chatId);
      } else {
        await handleProductLookup(chatId, sub);
      }
      return;
    }

    // Tra cứu nhanh mã đơn TS-..., NK..., ORD..., ORDER... hoặc #123456
    if (/^#?(TS|NK|ORD|ORDER)[\w-]+/i.test(text) || /^#\d{4,}$/.test(text)) {
      await handleDonHang(chatId, text);
      return;
    }

    // Tự động nhận diện Số điện thoại (10-11 số) hoặc Email để tra cứu khách hàng
    if (/^(?:0|\+84)\d{9,10}$/.test(text) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
      await handleUserLookup(chatId, text);
      return;
    }

    // Mặc định: Trợ lý AI Điều Hành (Gemini Copilot) hoặc Menu thông minh
    await handleAICopilotOrMenu(chatId, text, msg.from?.first_name);
  }
}
