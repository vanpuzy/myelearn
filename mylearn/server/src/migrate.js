import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, waitForDb } from './db/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCK_ID = 727001; // khoá advisory: nhiều instance khởi động cùng lúc chỉ 1 cái chạy migrate

export async function migrate() {
  const sql = fs.readFileSync(path.join(__dirname, 'db', 'schema.sql'), 'utf8');
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [LOCK_ID]);
    await client.query(sql);
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [LOCK_ID]).catch(() => {});
    client.release();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await waitForDb();
  await migrate();
  console.log('[db] Đã áp dụng schema.');
  await pool.end();
}
