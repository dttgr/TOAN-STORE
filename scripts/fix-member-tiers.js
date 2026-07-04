const mysql = require('mysql2/promise');
require('dotenv').config();

async function fixUserTiers() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'toan_store',
    port: parseInt(process.env.DB_PORT) || 3306,
  };

  console.log(`Connecting to database: ${config.database}...`);
  let connection;
  try {
    connection = await mysql.createConnection(config);

    // Get all users
    const [users] = await connection.query(
      'SELECT id, email, full_name, lifetime_points, membership_tier FROM users'
    );
    console.log(`Found ${users.length} users.`);

    let updatedCount = 0;
    for (const user of users) {
      const lp = user.lifetime_points || 0;
      let expectedTier = 'bronze';
      if (lp >= 10000) expectedTier = 'platinum';
      else if (lp >= 5000) expectedTier = 'gold';
      else if (lp >= 1000) expectedTier = 'silver';

      if (user.membership_tier !== expectedTier) {
        console.log(
          `Updating User ${user.email} (${user.full_name || 'No Name'}): current tier is '${user.membership_tier}', expected '${expectedTier}' based on ${lp} points.`
        );
        await connection.query(
          'UPDATE users SET membership_tier = ?, tier_updated_at = NOW() WHERE id = ?',
          [expectedTier, user.id]
        );
        updatedCount++;
      }
    }

    console.log(`Successfully updated ${updatedCount} users.`);
    await connection.end();
  } catch (error) {
    console.error('Error fixing user tiers:', error);
    if (connection) await connection.end();
  }
}

fixUserTiers();
