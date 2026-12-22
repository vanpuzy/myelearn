// Cache trong bộ nhớ cho dữ liệu đọc nhiều, ít thay đổi (danh mục, bảng xếp hạng...).
// Mỗi instance có cache riêng; khi cần cache dùng chung giữa nhiều instance -> thay bằng Redis.
const store = new Map();

export async function cached(key, ttlSeconds, loader) {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = await loader();
  store.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
  return value;
}

export const invalidate = (key) => store.delete(key);
