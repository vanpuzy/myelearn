// Thông báo nhỏ góc dưới màn hình: toast('Đã lưu'), toast('Lỗi', 'error')
let box;
export function toast(message, type = 'info') {
  if (!box) {
    box = document.createElement('div');
    box.className = 'toast-box';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  box.appendChild(el);
  setTimeout(() => el.classList.add('hide'), 2600);
  setTimeout(() => el.remove(), 3000);
}
