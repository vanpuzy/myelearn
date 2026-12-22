import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../../db/index.js';
import { httpError } from '../../middleware/auth.js';
import { publicUser } from '../auth.js';

const r = Router();
const int = (v) => parseInt(v, 10) || 0;

r.get('/users', async (req, res) => {
  const page = Math.max(1, int(req.query.page) || 1);
  const pageSize = 20;
  const params = [];
  const where = [];
  if (req.query.q) {
    params.push(`%${req.query.q}%`);
    where.push(`(u.full_name ILIKE $1 OR u.username ILIKE $1 OR u.email ILIKE $1 OR u.department ILIKE $1)`);
  }
  if (req.query.role) { params.push(req.query.role); where.push(`u.role = $${params.length}`); }
  params.push(pageSize, (page - 1) * pageSize);
  const rows = await db.all(
    `SELECT u.id, u.username, u.email, u.full_name, u.department, u.role, u.created_at,
            (SELECT COUNT(*) FROM enrollments e WHERE e.user_id = u.id) AS enrollments,
            (SELECT COUNT(*) FROM enrollments e WHERE e.user_id = u.id AND e.status = 'completed') AS completed,
            (SELECT COUNT(*) FROM exam_attempts a WHERE a.user_id = u.id) AS attempts,
            COUNT(*) OVER () AS total
       FROM users u ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY u.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    ...params,
  );
  const total = rows[0]?.total || 0;
  rows.forEach((x) => delete x.total);
  res.json({ items: rows, total, page, totalPages: Math.ceil(total / pageSize) });
});

r.post('/users', async (req, res) => {
  const { username, email, full_name, password, role = 'student', department } = req.body || {};
  if (!username || !email || !full_name || !password) throw httpError(400, 'Nhập đầy đủ tên đăng nhập, email, họ tên, mật khẩu');
  if (!/^[a-zA-Z0-9_.]{3,50}$/.test(username)) throw httpError(400, 'Tên đăng nhập 3–50 ký tự: chữ, số, _ hoặc .');
  if (String(password).length < 6) throw httpError(400, 'Mật khẩu tối thiểu 6 ký tự');
  if (!['student', 'admin'].includes(role)) throw httpError(400, 'Vai trò không hợp lệ');
  const exists = await db.get(`SELECT 1 FROM users WHERE lower(username) = lower($1) OR lower(email) = lower($2)`, username, email);
  if (exists) throw httpError(409, 'Tên đăng nhập hoặc email đã tồn tại');
  const u = await db.get(
    `INSERT INTO users (username, email, password_hash, full_name, role, department)
     VALUES ($1, lower($2), $3, $4, $5, $6) RETURNING *`,
    username, email, await bcrypt.hash(password, 10), full_name.trim(), role, department || null,
  );
  res.status(201).json(publicUser(u));
});

r.put('/users/:id', async (req, res) => {
  const id = int(req.params.id);
  const { full_name, email, department, role } = req.body || {};
  if (role !== undefined && !['student', 'admin'].includes(role)) throw httpError(400, 'Vai trò không hợp lệ');
  if (id === req.user.id && role === 'student') throw httpError(400, 'Bạn không thể tự hạ quyền của chính mình');
  if (email) {
    const dup = await db.get(`SELECT 1 FROM users WHERE lower(email) = lower($1) AND id <> $2`, email, id);
    if (dup) throw httpError(409, 'Email đã được sử dụng');
  }
  const u = await db.get(
    `UPDATE users SET full_name = COALESCE($2, full_name), email = COALESCE(lower($3), email),
                      department = COALESCE($4, department), role = COALESCE($5::user_role, role)
      WHERE id = $1 RETURNING *`,
    id, full_name?.trim() || null, email || null, department ?? null, role || null,
  );
  if (!u) throw httpError(404, 'Không tìm thấy người dùng');
  res.json(publicUser(u));
});

r.post('/users/:id/reset-password', async (req, res) => {
  const password = String(req.body?.password || '');
  if (password.length < 6) throw httpError(400, 'Mật khẩu tối thiểu 6 ký tự');
  const row = await db.get(
    `UPDATE users SET password_hash = $2 WHERE id = $1 RETURNING id`, int(req.params.id), await bcrypt.hash(password, 10),
  );
  if (!row) throw httpError(404, 'Không tìm thấy người dùng');
  res.json({ ok: true });
});

export default r;
