import pg from 'pg';

// COUNT(*) trả về bigint, AVG/NUMERIC trả về numeric -> chuyển sang number cho tiện
pg.types.setTypeParser(20, (v) => parseInt(v, 10));
pg.types.setTypeParser(1700, (v) => parseFloat(v));

export const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL || 'postgres://mylearn:mylearn@localhost:5433/mylearn',
  // Mỗi instance API giữ tối đa N kết nối. Khi chạy nhiều instance, tổng
  // (instances × max) phải < max_connections của Postgres, hoặc đặt PgBouncer phía trước.
  max: Number(process.env.PG_POOL_MAX || 20),
  idleTimeoutMillis: 30000,
});

const executor = (c) => ({
  all: async (sql, ...p) => (await c.query(sql, p)).rows,
  get: async (sql, ...p) => (await c.query(sql, p)).rows[0],
  run: async (sql, ...p) => c.query(sql, p),
});

/** Executor mặc định dùng pool. Các service nhận `q` để chạy được cả trong transaction. */
export const db = executor(pool);

export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const r = await fn(executor(client));
    await client.query('COMMIT');
    return r;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function waitForDb(retries = 30) {
  for (let i = 1; i <= retries; i++) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (e) {
      if (i === retries) throw e;
      console.log(`[db] chờ PostgreSQL... (${i})`);
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}
