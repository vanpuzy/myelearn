import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui.jsx';

export default function NotFound() {
  return (
    <div className="container center">
      <EmptyState text="Không tìm thấy trang bạn yêu cầu" />
      <Link className="btn btn-primary" to="/">Về trang chủ</Link>
    </div>
  );
}
