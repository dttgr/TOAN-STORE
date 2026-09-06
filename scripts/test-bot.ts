import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function main() {
  console.log('Testing interactive 2-way Telegram bot...');
  const { handleTelegramUpdate } = await import('@/lib/telegram/bot-handler');

  console.log('1. Sending /menu with Inline Keyboard Buttons...');
  await handleTelegramUpdate({
    update_id: 1001,
    message: {
      message_id: 101,
      chat: { id: 1360461317, type: 'private' },
      from: { id: 1360461317, first_name: 'Đặng Thanh Toàn' },
      text: '/menu',
      date: Math.floor(Date.now() / 1000),
    },
  });

  console.log('✅ Menu sent to phone successfully!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
