import { NextRequest } from 'next/server';
import { requirePermission } from '@/lib/auth/auth';
import { ResponseWrapper } from '@/lib/api/api-response';
import { getTelegramConfig } from '@/lib/telegram/config';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const action = body.action || 'ping'; // 'ping' | 'send_test' | 'sync_commands'

    const requiredPerm = action === 'ping' ? 'read:settings' : 'write:settings';
    const admin = await requirePermission(requiredPerm);
    if (!admin) {
      return ResponseWrapper.forbidden(
        action === 'ping'
          ? 'Bạn không có quyền thực hiện kiểm tra bot (Yêu cầu quyền read:settings)'
          : 'Bạn không có quyền thực hiện hành động này (Yêu cầu quyền write:settings)'
      );
    }

    const config = await getTelegramConfig();
    const token = config.botToken;

    if (!token) {
      return ResponseWrapper.error('Chưa cấu hình Telegram Bot Token', 400);
    }

    if (action === 'ping') {
      const res = await fetch(`https://api.telegram.org/bot${token}/getMe`);
      const data = await res.json();

      if (!data.ok) {
        return ResponseWrapper.error(
          `Telegram API Error: ${data.description || 'Không thể kết nối bot'}`,
          400
        );
      }

      return ResponseWrapper.success(
        {
          connected: true,
          bot: data.result,
        },
        `Kết nối thành công tới bot @${data.result.username} (${data.result.first_name})`
      );
    }

    if (action === 'test_chat_id') {
      const targetChatId = String(body.chatId || '').trim();
      if (!targetChatId) {
        return ResponseWrapper.error('Vui lòng cung cấp Chat ID cần kiểm tra', 400);
      }

      const testMsg = `
👋 <b>[ XÁC THỰC KẾT NỐI TOAN STORE ]</b>
────────────────
<b>Thời gian:</b> ${new Date().toLocaleString('vi-VN')}
<b>Người kích hoạt:</b> ${admin.email || admin.userId}
<b>Chat ID của bạn:</b> <code>${targetChatId}</code>
────────────────
<i>✅ Chat ID của bạn đã được liên kết thành công với Hệ Thống Quản Trị TOAN STORE.</i>
      `.trim();

      try {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: targetChatId,
            text: testMsg,
            parse_mode: 'HTML',
          }),
        });
        const data = await res.json();
        if (!data.ok) {
          return ResponseWrapper.error(
            `Lỗi Telegram: ${data.description || 'Không thể gửi tin nhắn. Hãy chắc chắn bạn đã chat /start với Bot.'}`,
            400
          );
        }

        return ResponseWrapper.success(
          { ok: true, result: data.result },
          `Đã bắn tin nhắn kiểm tra thành công tới Chat ID ${targetChatId}!`
        );
      } catch (err: any) {
        return ResponseWrapper.error(`Lỗi gửi tin: ${err.message}`, 500);
      }
    }

    if (action === 'send_test') {
      const chatIds = config.authorizedChatIds;
      if (chatIds.length === 0) {
        return ResponseWrapper.error('Chưa có Chat ID nào được ủy quyền trong cấu hình', 400);
      }

      const results = [];
      const testMsg = `
🔔 <b>[ TEST THÔNG BÁO TỪ TOAN STORE ADMIN ]</b>
────────────────
<b>Thời gian:</b> ${new Date().toLocaleString('vi-VN')}
<b>Người kích hoạt:</b> ${admin.email || admin.userId}
<b>Trạng thái hệ thống:</b> 🟢 <b>Hoạt động ổn định</b>
────────────────
<i>Đây là tin nhắn kiểm thử cấu hình bot từ trang Quản trị Admin Web TOAN STORE.</i>
      `.trim();

      for (const chatId of chatIds) {
        try {
          const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text: testMsg,
              parse_mode: 'HTML',
            }),
          });
          const data = await res.json();
          results.push({ chatId, ok: data.ok, description: data.description });
        } catch (err: any) {
          results.push({ chatId, ok: false, error: err.message });
        }
      }

      const successCount = results.filter((r) => r.ok).length;
      return ResponseWrapper.success(
        {
          results,
        },
        `Đã gửi tin nhắn test tới ${successCount}/${chatIds.length} Chat ID.`
      );
    }

    if (action === 'sync_commands') {
      const commands = [
        { command: 'menu', description: '🎛️ Bảng điều khiển trung tâm & Menu chính' },
        { command: 'baocao', description: '📊 Báo cáo doanh thu & đơn hôm nay' },
        { command: 'kho', description: '📦 Kiểm tra tồn kho & mẫu sắp hết hàng' },
        { command: 'order', description: '🛒 Quản lý đơn hàng (list, pending, confirm)' },
        { command: 'rma', description: '🔄 Yêu cầu đổi trả hàng & bảo hành' },
        { command: 'user', description: '👥 Khách hàng VIP & tra cứu hồ sơ' },
        { command: 'banchay', description: '🔥 Top 5 mẫu giày bán chạy nhất' },
        { command: 'voucher', description: '🎟️ Danh sách mã giảm giá đang kích hoạt' },
        { command: 'reviews', description: '⭐ Đánh giá khách hàng mới nhất' },
        { command: 'system', description: '⚡ Trạng thái tài nguyên & sức khỏe hệ thống' },
      ];

      const res = await fetch(`https://api.telegram.org/bot${token}/setMyCommands`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commands }),
      });

      const data = await res.json();
      if (!data.ok) {
        return ResponseWrapper.error(`Lỗi đồng bộ lệnh: ${data.description}`, 400);
      }

      return ResponseWrapper.success(
        {
          commands,
        },
        'Đã đồng bộ 10 lệnh điều hành chính thức lên nút [Menu] Telegram thành công!'
      );
    }

    return ResponseWrapper.error('Action không hợp lệ', 400);
  } catch (error) {
    console.error('[API Telegram Test POST] Error:', error);
    return ResponseWrapper.serverError('Internal server error');
  }
}
