const mysql = require('mysql2/promise');
require('dotenv').config();

async function listEmails() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'toan_store',
    port: parseInt(process.env.DB_PORT) || 3306,
  };

  let connection;
  try {
    connection = await mysql.createConnection(config);
    const [rows] = await connection.query('SELECT name, slug FROM email_templates ORDER BY name');
    console.log(`Found ${rows.length} email templates in DB:`);
    for (const r of rows) {
      console.log(`- ${r.name} (${r.slug})`);
    }
    await connection.end();
  } catch (error) {
    console.error('Error list emails:', error);
    if (connection) await connection.end();
  }
}

listEmails();
