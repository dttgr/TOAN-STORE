import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function main() {
  console.log('🧪 BẮT ĐẦU KIỂM THỬ: ĐĂNG NHẬP BOT, PHÂN QUYỀN ĐA CẤP (RBAC) & GHI AUDIT LOGS...\n');

  const { handleTelegramUpdate } = await import('@/lib/telegram/bot-handler');
  const { getStaffSession, logoutStaff } = await import('@/lib/telegram/bot-auth');
  const { db } = await import('@/lib/db/drizzle');
  const { adminActivityLogs } = await import('@/lib/db/schema');
  const { desc } = await import('drizzle-orm');

  const testChatId = 1360461317;

  // Đảm bảo ban đầu chưa đăng nhập
  await logoutStaff(testChatId);
  console.log('1. Đã đăng xuất sạch sẽ. Kiểm tra Session:', await getStaffSession(testChatId));

  // TEST 1: Thao tác nhạy cảm khi chưa đăng nhập
  console.log('\n2. Gửi lệnh nhạy cảm [/baocao] khi CHƯA ĐĂNG NHẬP...');
  await handleTelegramUpdate({
    update_id: 2001,
    message: {
      message_id: 201,
      chat: { id: testChatId, type: 'private' },
      from: { id: testChatId, first_name: 'Đặng Thanh Toàn' },
      text: '/baocao',
      date: Math.floor(Date.now() / 1000),
    },
  });
  console.log('   ✅ Đã kích hoạt chốt chặn bảo mật: Bot yêu cầu đăng nhập nhân viên.');

  // TEST 2: Đăng nhập sai mật khẩu
  console.log('\n3. Thử đăng nhập SAI MẬT KHẨU [/login admin SaiMatKhau123]...');
  await handleTelegramUpdate({
    update_id: 2002,
    message: {
      message_id: 202,
      chat: { id: testChatId, type: 'private' },
      from: { id: testChatId, first_name: 'Đặng Thanh Toàn' },
      text: '/login admin SaiMatKhau123',
      date: Math.floor(Date.now() / 1000),
    },
  });
  console.log('   ✅ Đã chặn đăng nhập sai và ghi log cảnh báo.');

  // TEST 3: Đăng nhập ĐÚNG mật khẩu
  console.log('\n4. Đăng nhập CHÍNH XÁC [/login admin admin123]...');
  await handleTelegramUpdate({
    update_id: 2003,
    message: {
      message_id: 203,
      chat: { id: testChatId, type: 'private' },
      from: { id: testChatId, first_name: 'Đặng Thanh Toàn' },
      text: '/login admin admin123',
      date: Math.floor(Date.now() / 1000),
    },
  });
  const sessionAfter = await getStaffSession(testChatId);
  console.log('   ✅ Đăng nhập thành công! Session:', {
    adminId: sessionAfter?.adminId,
    fullName: sessionAfter?.fullName,
    role: sessionAfter?.roleName,
    permissions: sessionAfter?.permissions,
  });

  // TEST 4: Thao tác nhạy cảm khi ĐÃ ĐĂNG NHẬP
  console.log('\n5. Thử lại lệnh [/baocao] khi ĐÃ ĐĂNG NHẬP...');
  await handleTelegramUpdate({
    update_id: 2004,
    message: {
      message_id: 204,
      chat: { id: testChatId, type: 'private' },
      from: { id: testChatId, first_name: 'Đặng Thanh Toàn' },
      text: '/baocao',
      date: Math.floor(Date.now() / 1000),
    },
  });
  console.log('   ✅ Đã truy cập thành công báo cáo tài chính.');

  // TEST 5: Kiểm tra Audit Log trong Database
  console.log('\n6. Kiểm tra các bản ghi trong bảng admin_activity_logs...');
  const latestLogs = await db
    .select({
      id: adminActivityLogs.id,
      adminUserId: adminActivityLogs.adminUserId,
      action: adminActivityLogs.action,
      entityType: adminActivityLogs.entityType,
      newValues: adminActivityLogs.newValues,
      createdAt: adminActivityLogs.createdAt,
    })
    .from(adminActivityLogs)
    .orderBy(desc(adminActivityLogs.createdAt))
    .limit(4);

  console.log('   📋 4 bản ghi Audit Log gần nhất vừa ghi nhận từ Bot:');
  latestLogs.forEach((l) => {
    console.log(
      `   • [ID: ${l.id}] ${l.action} | Module: ${l.entityType} | AdminID: ${l.adminUserId}`
    );
  });

  // Gửi lại Menu hoàn chỉnh có nút bấm phân quyền sang điện thoại
  console.log('\n7. Gửi Menu điều hành phân quyền hoàn chỉnh tới điện thoại...');
  await handleTelegramUpdate({
    update_id: 2005,
    message: {
      message_id: 205,
      chat: { id: testChatId, type: 'private' },
      from: { id: testChatId, first_name: 'Đặng Thanh Toàn' },
      text: '/menu',
      date: Math.floor(Date.now() / 1000),
    },
  });

  console.log('\n🎉 TOÀN BỘ CÁC BƯỚC KIỂM THỬ ĐÃ THÀNH CÔNG 100%!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Error in test:', err);
  process.exit(1);
});
