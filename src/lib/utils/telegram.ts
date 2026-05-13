/**
 * Utility to send notifications to a Telegram Bot/Channel.
 * Used for alerting Super Admins about sensitive actions or system failures.
 */
export async function sendTelegramMessage(message: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    // Silent fail if not configured, or log to console
    // console.warn('Telegram notifications not configured');
    return false;
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
      }),
    });

    const data = await response.json();
    return data.ok;
  } catch (error) {
    console.error('Failed to send Telegram message:', error);
    return false;
  }
}

/**
 * Special notification for sensitive administrative actions.
 */
export async function notifySensitiveAction(data: {
  adminName: string;
  action: string;
  module: string;
  details?: string;
  ip?: string;
}) {
  const message = `
<b>[ CẢNH BÁO HÀNH ĐỘNG ]</b>
────────────────
<b>Nhân viên:</b> ${data.adminName}
<b>Hành động:</b> <code>${data.action}</code>
<b>Module:</b> ${data.module}
<b>Thời gian:</b> ${new Date().toLocaleString('vi-VN')}
<b>IP:</b> ${data.ip || 'Unknown'}
${data.details ? `\n<b>Chi tiết:</b> ${data.details}` : ''}
────────────────
<i>Vui lòng kiểm tra Audit Logs để biết thêm chi tiết.</i>
  `.trim();

  return sendTelegramMessage(message);
}

/**
 * Notification for low stock alerts.
 */
export async function notifyLowStock(data: {
  productName: string;
  size: string;
  currentStock: number;
  threshold: number;
}) {
  const message = `
<b>[ CẢNH BÁO KHO THẤP ]</b>
────────────────
<b>Sản phẩm:</b> ${data.productName}
<b>Size:</b> <code>${data.size}</code>
<b>Số lượng tồn:</b> ${data.currentStock} (Dưới ngưỡng ${data.threshold})
────────────────
<i>Vui lòng nhập thêm hàng để tránh gián đoạn kinh doanh.</i>
  `.trim();

  return sendTelegramMessage(message);
}
