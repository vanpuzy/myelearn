export function slugify(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

/** Lấy các trường được phép từ body; bỏ qua undefined. */
export function pick(body, fields) {
  const out = {};
  for (const f of fields) if (body?.[f] !== undefined) out[f] = body[f];
  return out;
}

/** Tạo câu UPDATE động: buildUpdate('courses', id, { title: 'x' }) */
export function buildUpdate(table, id, data, extra = '') {
  const keys = Object.keys(data);
  if (!keys.length) return null;
  const sets = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
  return { sql: `UPDATE ${table} SET ${sets}${extra} WHERE id = $1 RETURNING *`, params: [id, ...keys.map((k) => data[k])] };
}
