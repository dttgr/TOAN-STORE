import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema';

/**
 * Enterprise Database Master-Replica Router
 * Tự động điều hướng các truy vấn ĐỌC (SELECT) tới cụm Read Replicas
 * và các truy vấn GHI (INSERT/UPDATE/DELETE) tới CSDL Master.
 */

const masterPool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'toan_store',
  port: Number(process.env.DB_PORT || 3306),
  waitForConnections: true,
  connectionLimit: 20,
});

const replicaHost = process.env.DB_REPLICA_HOST || process.env.DB_HOST || 'localhost';
const replicaPool = mysql.createPool({
  host: replicaHost,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'toan_store',
  port: Number(process.env.DB_PORT || 3306),
  waitForConnections: true,
  connectionLimit: 40, // Cho phép gấp đôi kết nối đọc lúc Flash Sale
});

export const dbMaster = drizzle(masterPool, { schema, mode: 'default' });
export const dbReplica = drizzle(replicaPool, { schema, mode: 'default' });

/**
 * Lựa chọn kết nối CSDL phù hợp theo tác vụ (Read vs Write)
 */
export function getDbConnection(isWriteOperation = false) {
  return isWriteOperation ? dbMaster : dbReplica;
}
