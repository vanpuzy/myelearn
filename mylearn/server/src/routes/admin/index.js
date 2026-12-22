import { Router } from 'express';
import { db } from '../../db/index.js';
import stats from './stats.js';
import content from './content.js';
import exams from './exams.js';
import users from './users.js';

const r = Router();

// Kiểm tra quyền admin từ DB (không tin role trong JWT cũ – phòng khi vừa bị hạ quyền)
r.use(async (req, res, next) => {
  const u = await db.get(`SELECT role FROM users WHERE id = $1`, req.user.id);
  if (u?.role !== 'admin') return res.status(403).json({ error: 'Bạn không có quyền quản trị' });
  next();
});

r.use(stats, content, exams, users);

export default r;
