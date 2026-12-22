import { useRef } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { CountBadge, CourseCard, EmptyState, ErrorBox, Spinner, Thumb } from '../components/ui.jsx';
import { useApi } from '../lib/api.js';
import { fmtNumber } from '../lib/format.js';

const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Buổi sáng tràn đầy năng lượng – bắt đầu một bài học ngắn nhé!';
  if (h < 14) return 'Tranh thủ giờ nghỉ trưa, 15 phút là đủ cho một bài học.';
  if (h < 18) return 'Chiều nay học gì nào? Tiếp tục khoá học đang dang dở nhé.';
  return 'Buổi tối yên tĩnh là lúc tuyệt vời để học thêm điều mới.';
}

function MiniCourse({ course }) {
  return (
    <Link to={`/courses/${course.slug}`} className="mini-course">
      <Thumb course={course} />
      <div className="chips">{course.category_name && <span className="chip">{course.category_name}</span>}</div>
      <h4 className="clamp-2">{course.title}</h4>
      <div className="course-meta">
        {course.rating_count > 0 && <span className="rating"><Icon name="star" size={16} fill="currentColor" /> {course.rating_avg}({course.rating_count})</span>}
        <span><Icon name="users" size={16} /> {fmtNumber(course.learner_count)}</span>
        {course.my_progress > 0 && <span className="text-red">{course.my_progress}%</span>}
      </div>
    </Link>
  );
}

function Carousel({ title, icon, items, emptyText }) {
  const ref = useRef(null);
  const go = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth, behavior: 'smooth' });
  return (
    <section className="home-card">
      <div className="home-card-head">
        <h3><Icon name={icon} size={18} /> {title}</h3>
        {items.length > 1 && (
          <div className="mini-nav">
            <button onClick={() => go(-1)} aria-label="Trước"><Icon name="left" size={14} /></button>
            <button onClick={() => go(1)} aria-label="Sau"><Icon name="right" size={14} /></button>
          </div>
        )}
      </div>
      {items.length ? (
        <div className="snap-row" ref={ref}>
          {items.map((c) => <MiniCourse key={c.id} course={c} />)}
        </div>
      ) : <EmptyState text={emptyText} />}
    </section>
  );
}

export default function Home() {
  const { data, loading, error, reload } = useApi('/me/dashboard');
  const rowRef = useRef(null);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const { user, weekly, stats } = data;
  const firstName = user.full_name.split(' ').slice(-1)[0];
  const pct = Math.min(100, Math.round((weekly.active_days.length / weekly.target_days) * 100));

  return (
    <div className="container">
      <section className="hello-card">
        <div>
          <h1>Xin chào {firstName},</h1>
          <p>{greeting()} Bạn có {stats.in_progress} khoá học đang học{stats.pending_required_exams ? ` và ${stats.pending_required_exams} bài thi bắt buộc cần hoàn thành` : ''}.</p>
        </div>
        <div className="hello-art" aria-hidden="true"><i /><i /><i /></div>
      </section>

      <section className="banner">
        <div>
          <span className="banner-kicker">Học tập linh hoạt</span>
          <h2>Mỗi ngày một bài học</h2>
          <p>Mọi lúc · Mọi nơi · Hiệu quả</p>
          <Link className="btn btn-white" to="/courses">Khám phá khoá học <Icon name="arrowRight" size={18} /></Link>
        </div>
        <div className="banner-art" aria-hidden="true"><i /><i /><i /><i /></div>
      </section>

      <div className="home-grid">
        <Carousel title="Khoá học đang học" icon="book" items={data.in_progress} emptyText="Bạn chưa tham gia khoá học nào" />
        <Carousel title="Khoá học bắt buộc" icon="target" items={data.required_courses} emptyText="Bạn đã hoàn thành tất cả khoá bắt buộc 🎉" />
        <section className="home-card">
          <div className="home-card-head"><h3><Icon name="gauge" size={18} /> Tiến độ học tập</h3></div>
          <div className="weekly">
            <b>Mục tiêu học tập tuần này</b>
            <small className="muted">Tôi đặt mục tiêu học {weekly.target_days} ngày/tuần</small>
            <div className="week-days">
              {DAYS.map((d, i) => (
                <span key={d} className={weekly.active_days.includes(i + 1) ? 'on' : ''}>{d}</span>
              ))}
            </div>
            <Link to="/profile" className="link small">Sửa mục tiêu</Link>
          </div>
          <div className="study-hours">
            <b>Thời gian học tuần này</b>
            <div className="donut-row">
              <div className="donut" style={{ '--p': pct }}><span>{Math.round(weekly.study_minutes / 6) / 10}h</span></div>
              <ul>
                <li><i className="dot-orange" /> {weekly.active_days.length}/{weekly.target_days} ngày đạt mục tiêu</li>
                <li><i className="dot-grey" /> {stats.completed} khoá đã hoàn thành</li>
                <li><i className="dot-grey" /> {stats.certificates} chứng chỉ</li>
              </ul>
            </div>
          </div>
        </section>
      </div>

      <hr className="sep" />

      <section>
        <div className="section-head">
          <h2>Khoá học được đánh giá cao <CountBadge value={data.top_rated.length} /></h2>
          <div className="round-nav">
            <button onClick={() => rowRef.current?.scrollBy({ left: -600, behavior: 'smooth' })} aria-label="Trước"><Icon name="left" /></button>
            <button className="on" onClick={() => rowRef.current?.scrollBy({ left: 600, behavior: 'smooth' })} aria-label="Sau"><Icon name="right" /></button>
          </div>
        </div>
        <div className="card-row" ref={rowRef}>
          {data.top_rated.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
      </section>
    </div>
  );
}
