import mysql, { Pool, PoolOptions, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { env } from '../config/env';

const opts: PoolOptions = {
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  queueLimit: 0,
  dateStrings: false,
  timezone: 'Z',
  multipleStatements: false,
  decimalNumbers: true,
};

export const pool: Pool = mysql.createPool(opts);

// mysql2's strict types require ExecuteValues which is narrower than unknown[].
// At the route layer we already validate inputs with zod, so we accept unknown
// here and cast at the boundary.
export async function query<T extends RowDataPacket[]>(
  sql: string,
  params: readonly unknown[] | Record<string, unknown> = [],
): Promise<T> {
  const [rows] = await pool.query<T>(sql, params as never);
  return rows;
}

export async function execute(
  sql: string,
  params: readonly unknown[] | Record<string, unknown> = [],
): Promise<ResultSetHeader> {
  const [result] = await pool.execute<ResultSetHeader>(sql, params as never);
  return result;
}

export async function withTransaction<T>(
  fn: (conn: mysql.PoolConnection) => Promise<T>,
): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function healthcheck(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}
