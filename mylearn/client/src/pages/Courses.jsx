import { useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { CountBadge, CourseCard, EmptyState, ErrorBox, Spinner } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';

function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 2) pages.push(i);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }
  return (
    <div className="pagination">
      <button disabled={page === 1} onClick={() => onChange(1)} aria-label="Trang đầu">«</button>
      <button disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Trang trước"><Icon name="left" size={16} /></button>
      {pages.map((p, i) => p === '…'
        ? <span key={'e' + i}>…</span>
        : <button key={p} className={p === page ? 'active' : ''} onClick={() => onChange(p)}>{String(p).padStart(2, '0')}</button>)}
      <button disabled={page === totalPages} onClick={() => onChange(page + 1)} aria-label="Trang sau"><Icon name="right" size={16} /></button>
      <button disabled={page === totalPages} onClick={() => onChange(totalPages)} aria-label="Trang cuối">»</button>
    </div>
  );
}

export default function Courses() {
  const [sp, setSp] = useSearchParams();
  const view = sp.get('view') || 'grid';
  const page = parseInt(sp.get('page'), 10) || 1;

  const query = new URLSearchParams();
  ['q', 'category', 'type', 'status', 'sort'].forEach((k) => sp.get(k) && query.set(k, sp.get(k)));
  query.set('page', page);
  query.set('pageSize', 12);

  const cats = useApi('/categories');
  const { data, loading, error, reload } = useApi(`/courses?${query}`);

  const update = (k, v) => {
    const next = new URLSearchParams(sp);
    v ? next.set(k, v) : next.delete(k);
    if (k !== 'page') next.delete('page');
    setSp(next);
  };

  return (
    <div className="container">
      <h1 className="page-title">Thư viện khoá học</h1>
      <div className="filter-bar">
        <select value={sp.get('category') || ''} onChange={(e) => update('category', e.target.value)}>
          <option value="">Lĩnh vực đào tạo</option>
          {cats.data?.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select value={sp.get('type') || ''} onChange={(e) => update('type', e.target.value)}>
          <option value="">Loại khoá học</option>
          <option value="required">Bắt buộc</option>
          <option value="optional">Tự chọn</option>
        </select>
        <select value={sp.get('status') || ''} onChange={(e) => update('status', e.target.value)}>
          <option value="">Trạng thái</option>
          <option value="enrolled">Đang học</option>
          <option value="completed">Đã hoàn thành</option>
          <option value="not_enrolled">Chưa tham gia</option>
        </select>
        <button className="btn-icon-soft" onClick={() => setSp({})} title="Xoá bộ lọc"><Icon name="refresh" /></button>
        <div className="filter-right">
          <select value={sp.get('sort') || 'newest'} onChange={(e) => update('sort', e.target.value)}>
            <option value="newest">Mới nhất</option>
            <option value="popular">Nhiều người học</option>
            <option value="rating">Đánh giá cao</option>
            <option value="title">Tên A–Z</option>
          </select>
          <button className={`view-btn ${view === 'grid' ? 'on' : ''}`} onClick={() => update('view', 'grid')} aria-label="Dạng lưới"><Icon name="grid" /></button>
          <button className={`view-btn ${view === 'list' ? 'on' : ''}`} onClick={() => update('view', 'list')} aria-label="Dạng danh sách"><Icon name="list" /></button>
        </div>
      </div>

      {sp.get('q') && <p className="muted">Kết quả tìm kiếm cho “{sp.get('q')}”</p>}
      <h2 className="section-title">Danh sách khoá học <CountBadge value={data?.total ?? 0} /></h2>

      {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? (
        <EmptyState text="Không tìm thấy khoá học phù hợp" />
      ) : (
        <>
          <div className={view === 'grid' ? 'course-grid' : 'course-list'}>
            {data.items.map((c) => <CourseCard key={c.id} course={c} layout={view} />)}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => update('page', String(p))} />
        </>
      )}
    </div>
  );
}
