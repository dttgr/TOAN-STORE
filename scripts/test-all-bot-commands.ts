import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function run() {
  const { handleTelegramUpdate } = await import('@/lib/telegram/bot-handler');

  console.log('1. Testing callback cmd_baocao (Doanh Thu)...');
  await handleTelegramUpdate({
    update_id: 2001,
    callback_query: {
      id: 'cb1',
      from: { id: 1360461317 },
      data: 'cmd_baocao',
    },
  });

  console.log('2. Testing callback cmd_kho (Kho Sắp Hết)...');
  await handleTelegramUpdate({
    update_id: 2002,
    callback_query: {
      id: 'cb2',
      from: { id: 1360461317 },
      data: 'cmd_kho',
    },
  });

  console.log('3. Testing callback cmd_donmoi (5 Đơn Mới)...');
  await handleTelegramUpdate({
    update_id: 2003,
    callback_query: {
      id: 'cb3',
      from: { id: 1360461317 },
      data: 'cmd_donmoi',
    },
  });

  console.log('🎉 ALL COMMANDS EXECUTED AND DELIVERED TO TELEGRAM!');
  process.exit(0);
}
run().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
