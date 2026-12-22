import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { db } from '../db/index.js';
import { signToken, requireAuth, httpError } from '../middleware/auth.js';

const r = Router();

export const publicUser = (u) => ({
  id: u.id,
  username: u.username,
  email: u.email,
  full_name: u.full_name,
  avatar_url: u.avatar_url,
  department: u.department,
  role: u.role,
  weekly_target_days: u.weekly_target_days,
  created_at: u.created_at,
});

// Chống dò mật khẩu: giới hạn theo IP + tên đăng nhập (không chỉ IP, vì nhân viên
// công ty thường đi ra Internet chung 1 IP). Nhiều instance -> dùng Redis store.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => `${req.ip}|${String(req.body?.username || '').toLowerCase()}`,
  message: { error: 'Đăng nhập sai quá nhiều lần, vui lòng thử lại sau 15 phút' },
  standardHeaders: true,
  legacyHeaders: false,
});

r.post('/register', async (req, res) => {
  const { username, email, password, full_name } = req.body || {};
  if (!username || !email || !password || !full_name) throw httpError(400, 'Vui lòng nhập đầy đủ thông tin');
  if (!/^[a-zA-Z0-9_.]{3,50}$/.test(username)) throw httpError(400, 'Tên đăng nhập 3–50 ký tự, chỉ gồm chữ, số, dấu _ hoặc .');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw httpError(400, 'Email không hợp lệ');
  if (String(password).length < 6) throw httpError(400, 'Mật khẩu tối thiểu 6 ký tự');

  const exists = await db.get(
    `SELECT 1 FROM users WHERE lower(username) = lower($1) OR lower(email) = lower($2)`,
    username, email,
  );
  if (exists) throw httpError(409, 'Tên đăng nhập hoặc email đã tồn tại');

  const hash = await bcrypt.hash(password, 10);
  const u = await db.get(
    `INSERT INTO users (username, email, password_hash, full_name) VALUES ($1, lower($2), $3, $4) RETURNING *`,
    username, email, hash, full_name.trim(),
  );
  res.status(201).json({ token: signToken(u), user: publicUser(u) });
});

r.post('/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) throw httpError(400, 'Vui lòng nhập tên đăng nhập và mật khẩu');
  const u = await db.get(
    `SELECT * FROM users WHERE lower(username) = lower($1) OR lower(email) = lower($1)`,
    username,
  );
  if (!u || !(await bcrypt.compare(password, u.password_hash))) {
    throw httpError(401, 'Tên đăng nhập hoặc mật khẩu không đúng');
  }
  res.json({ token: signToken(u), user: publicUser(u) });
});

r.get('/me', requireAuth, async (req, res) => {
  const u = await db.get(`SELECT * FROM users WHERE id = $1`, req.user.id);
  if (!u) throw httpError(401, 'Tài khoản không tồn tại');
  res.json({ user: publicUser(u) });
});

export default r;
