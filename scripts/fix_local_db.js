const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

async function run() {
  const c = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '',
  });
  console.log('Connected to local 3306 as root!');

  const user = process.env.DB_USER || 'toan_app';
  const pass =
    process.env.DB_PASSWORD || 'ts_mysql_b6ef297f48c5b093860ef21a7b2f68624f967aeda667e8be';

  await c.query(`CREATE USER IF NOT EXISTS '${user}'@'%' IDENTIFIED BY '${pass}';`);
  await c.query(`CREATE USER IF NOT EXISTS '${user}'@'localhost' IDENTIFIED BY '${pass}';`);
  await c.query(`CREATE USER IF NOT EXISTS '${user}'@'127.0.0.1' IDENTIFIED BY '${pass}';`);
  await c.query(`GRANT ALL PRIVILEGES ON toan_store.* TO '${user}'@'%';`);
  await c.query(`GRANT ALL PRIVILEGES ON toan_store.* TO '${user}'@'localhost';`);
  await c.query(`GRANT ALL PRIVILEGES ON toan_store.* TO '${user}'@'127.0.0.1';`);
  await c.query('FLUSH PRIVILEGES;');
  console.log(`Successfully created and granted user ${user}!`);

  const [orders] = await c.query('SELECT COUNT(*) as count FROM toan_store.orders');
  console.log('Orders count in toan_store on 3306:', orders[0].count);
  await c.end();
}

run().catch((e) => console.error(e));
