import { NextResponse } from 'next/server';
import { notifyNewOrder, notifyPaymentReceived } from '@/lib/utils/telegram';

export const dynamic = 'force-dynamic';

/**
 * Diagnostic endpoint: Test Telegram Bot notification for New Order & Payment Received.
 * Truy cập: GET /api/test-telegram
 */
export async function GET() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return NextResponse.json(
      {
        success: false,
        message: 'Chưa thiết lập TELEGRAM_BOT_TOKEN hoặc TELEGRAM_CHAT_ID trong .env',
        instructions: [
          '1. Mở Telegram, tìm bot @BotFather để tạo bot mới và lấy BOT_TOKEN',
          '2. Tìm bot @userinfobot để lấy CHAT_ID cá nhân của bạn',
          '3. Gửi 1 tin nhắn bất kỳ (ví dụ: /start) cho Bot vừa tạo để kích hoạt trò chuyện',
          '4. Điền TELEGRAM_BOT_TOKEN và TELEGRAM_CHAT_ID vào file .env',
        ],
      },
      { status: 400 }
    );
  }

  try {
    // 1. Gửi tin nhắn test Đơn hàng mới
    const orderSent = await notifyNewOrder({
      orderNumber: 'TS-TEST' + Math.floor(100000 + Math.random() * 900000),
      totalAmount: 2490000,
      paymentMethod: 'sepay',
      customerName: 'Khách hàng Thử Nghiệm',
      phone: '0988776655',
      itemCount: 2,
      shippingAddress: '123 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    });

    // Chờ 1 giây
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // 2. Gửi tin nhắn test Tiền về tài khoản
    const paymentSent = await notifyPaymentReceived({
      orderNumber: 'TS-TEST' + Math.floor(100000 + Math.random() * 900000),
      amount: 2490000,
      gateway: 'SePay VietQR (MB Bank)',
      transactionId: 'MB' + Date.now(),
      accountNumber: '969248888',
      content: 'THANH TOAN DON HANG TEST',
    });

    return NextResponse.json({
      success: orderSent && paymentSent,
      orderSent,
      paymentSent,
      message:
        orderSent && paymentSent
          ? 'Tuyệt vời! Đã gửi thành công 2 tin nhắn test (Đơn hàng mới + Tiền về tài khoản) tới Telegram của bạn!'
          : 'Có lỗi khi gửi tin nhắn qua Telegram API. Vui lòng kiểm tra lại Bot Token và Chat ID.',
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: (err as Error).message,
      },
      { status: 500 }
    );
  }
}
