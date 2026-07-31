import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { executeQuery } from '../src/lib/db/connection';
import { hasPermission } from '../src/lib/auth/auth';

async function main() {
  console.log('--- TESTING MANAGER PERMISSIONS IN DB ---');

  const [manager]: any = await executeQuery(
    `SELECT u.id, u.username, u.email, u.role_id, r.name as role_name, u.token_version FROM admin_users u LEFT JOIN roles r ON u.role_id = r.id WHERE u.username = 'manager'`
  );

  console.log('👤 Manager User:', manager);

  if (!manager) {
    console.error('Manager user not found!');
    process.exit(1);
  }

  const permissions: any = await executeQuery(
    `SELECT p.id, p.name FROM role_permissions rp JOIN permissions p ON rp.permission_id = p.id WHERE rp.role_id = ?`,
    [manager.role_id]
  );

  console.log(`🔑 Permissions count for role_id ${manager.role_id}:`, permissions.length);
  console.log(
    'Permissions list:',
    permissions.map((p: any) => p.name)
  );

  const testAdminPayload = {
    userId: manager.id,
    email: manager.email,
    roleId: manager.role_id,
    role: manager.role_name,
    tv: manager.token_version,
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  const testPerms = [
    'read:products',
    'read:categories',
    'read:inventory',
    'read:orders',
    'read:dashboard',
    'read:data_requests',
    'read:users',
    'read:settings',
    'read:reports',
    'read:audit_logs',
  ];

  console.log('\n--- TESTING hasPermission HELPER ---');
  for (const perm of testPerms) {
    const isAllowed = await hasPermission(testAdminPayload, perm);
    console.log(`Permission '${perm}': ${isAllowed ? '✅ ALLOWED' : '❌ DENIED'}`);
  }

  process.exit(0);
}

main().catch(console.error);
