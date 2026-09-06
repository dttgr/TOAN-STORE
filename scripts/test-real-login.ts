import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function main() {
  const { loginStaff, getStaffSession } = await import('@/lib/telegram/bot-auth');
  const testChatId = 1360461317;

  console.log('Testing login with admin@toanstore.com and Thanhtoan6924@...');
  const res = await loginStaff(testChatId, 'admin@toanstore.com', 'Thanhtoan6924@');
  console.log('Result:', res.success, res.message);

  const session = await getStaffSession(testChatId);
  console.log('Active session:', {
    adminId: session?.adminId,
    email: session?.email,
    fullName: session?.fullName,
    roleName: session?.roleName,
    permissions: session?.permissions,
  });

  process.exit(0);
}

main().catch(console.error);
