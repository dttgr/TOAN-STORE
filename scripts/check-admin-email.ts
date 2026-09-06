import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function main() {
  const { db } = await import('@/lib/db/drizzle');
  const { adminUsers } = await import('@/lib/db/schema');
  const { decrypt, hashEmail } = await import('@/lib/security/encryption');

  const rows = await db.select().from(adminUsers);
  console.log('=== ADMIN USERS IN DB ===');
  for (const r of rows) {
    let dec = r.email;
    if (r.emailEncrypted) {
      try {
        dec = decrypt(r.emailEncrypted);
      } catch (e: any) {
        dec = 'err: ' + e.message;
      }
    }
    console.log({
      id: r.id,
      username: r.username,
      email: r.email,
      emailEncrypted: r.emailEncrypted ? r.emailEncrypted.slice(0, 20) + '...' : null,
      decryptedEmail: dec,
      fullName: r.fullName,
      roleId: r.roleId,
    });
  }

  const testEmail = 'admin@toanstore.com';
  const hashed = hashEmail(testEmail);
  console.log('\nTesting hash for', testEmail, '=>', hashed);
  const matched = rows.find((r) => r.emailHash === hashed || r.email === testEmail);
  console.log(
    'Found match?:',
    matched
      ? { id: matched.id, username: matched.username, fullName: matched.fullName }
      : 'NO MATCH'
  );
  process.exit(0);
}

main().catch(console.error);
