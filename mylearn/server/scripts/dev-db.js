// Chạy một PostgreSQL thật ngay trong project (chỉ dùng cho máy dev).
// Production: dùng PostgreSQL riêng / managed (RDS, Cloud SQL, Supabase...) và đặt DATABASE_URL.
import EmbeddedPostgres from 'embedded-postgres';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

// Nếu đã có PostgreSQL chạy ở cổng 5433 (vd đã chạy db:start ở terminal khác) thì không chạy thêm
const inUse = await new Promise((resolve) => {
  const s = net.connect(5433, '127.0.0.1');
  s.once('connect', () => { s.destroy(); resolve(true); });
  s.once('error', () => resolve(false));
});
if (inUse) {
  console.log('[db] PostgreSQL đã chạy sẵn ở cổng 5433, dùng luôn.');
  setInterval(() => {}, 1 << 30);
} else {
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.pgdata');
const firstRun = !fs.existsSync(path.join(dir, 'PG_VERSION'));

const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: 'mylearn',
  password: 'mylearn',
  port: 5433,
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  onLog: () => {},
});

// Xoá file khoá cũ nếu lần trước PostgreSQL bị tắt đột ngột
const pidFile = path.join(dir, 'postmaster.pid');
if (fs.existsSync(pidFile)) fs.rmSync(pidFile);

if (firstRun) await pg.initialise();
await pg.start();
if (firstRun) await pg.createDatabase('mylearn');

console.log('[db] PostgreSQL đang chạy: postgres://mylearn:mylearn@localhost:5433/mylearn');

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
setInterval(() => {}, 1 << 30); // giữ tiến trình sống
}
