const { db } = require('./src/lib/db/drizzle');
const { adminActivityLogs } = require('./src/lib/db/schema');
const { like, or, eq } = require('drizzle-orm');

async function main() {
  const logs = await db
    .select()
    .from(adminActivityLogs)
    .where(
      or(
        eq(adminActivityLogs.entityType, 'settings'),
        eq(adminActivityLogs.entityType, 'site_settings')
      )
    )
    .limit(10);
  console.log('Settings logs count:', logs.length);
  console.log('Settings logs sample:', logs);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
