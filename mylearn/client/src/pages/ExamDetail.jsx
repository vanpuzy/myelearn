import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import ExamInfoPanel from '../components/ExamInfoPanel.jsx';
import { useApi } from '../lib/api.js';

const PARENT = {
  required: ['/required-exams', 'Bài thi bắt buộc'],
  practice: ['/practice-exams', 'Thi thử'],
  course_quiz: ['/my-learning', 'Học tập của tôi'],
};

export default function ExamDetail() {
  const { id } = useParams();
  const { data } = useApi(`/exams/${id}`);
  const [to, label] = PARENT[data?.kind] || PARENT.required;
  return (
    <div className="container narrow">
      <div className="breadcrumb">
        <Link to={to}>{label}</Link><Icon name="right" size={14} /><span className="text-red">Thông tin bài thi</span>
      </div>
      {data?.course && <p className="muted">Thuộc khoá học: <Link className="link" to={`/courses/${data.course.slug}`}>{data.course.title}</Link></p>}
      {data?.description && <p className="muted">{data.description}</p>}
      <ExamInfoPanel examId={id} />
    </div>
  );
}
