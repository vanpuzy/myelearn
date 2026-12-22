import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './lib/auth.jsx';
import AppLayout from './components/AppLayout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Home from './pages/Home.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetail from './pages/CourseDetail.jsx';
import Learn from './pages/Learn.jsx';
import ExamList from './pages/ExamList.jsx';
import ExamDetail from './pages/ExamDetail.jsx';
import Attempt from './pages/Attempt.jsx';
import Review from './pages/Review.jsx';
import History from './pages/History.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Profile from './pages/Profile.jsx';
import NotFound from './pages/NotFound.jsx';
import AdminDashboard from './pages/admin/Dashboard.jsx';
import AdminCourses from './pages/admin/Courses.jsx';
import AdminCourseEdit from './pages/admin/CourseEdit.jsx';
import AdminExams from './pages/admin/Exams.jsx';
import AdminExamEdit from './pages/admin/ExamEdit.jsx';
import AdminUsers from './pages/admin/Users.jsx';

function RequireAdmin() {
  const { user } = useAuth();
  return user?.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />;
}

function RequireAuth() {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div className="page-loading"><div className="spinner" /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<RequireAuth />}>
        {/* Trang có sidebar + topbar */}
        <Route element={<AppLayout />}>
          <Route index element={<Home />} />
          <Route path="courses" element={<Courses />} />
          <Route path="courses/:id" element={<CourseDetail />} />
          <Route path="required-exams" element={<ExamList kind="required" />} />
          <Route path="practice-exams" element={<ExamList kind="practice" />} />
          <Route path="exams/:id" element={<ExamDetail />} />
          <Route path="my-learning" element={<History />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="admin" element={<RequireAdmin />}>
            <Route index element={<AdminDashboard />} />
            <Route path="courses" element={<AdminCourses />} />
            <Route path="courses/:id" element={<AdminCourseEdit />} />
            <Route path="exams" element={<AdminExams />} />
            <Route path="exams/:id" element={<AdminExamEdit />} />
            <Route path="users" element={<AdminUsers />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Trang toàn màn hình */}
        <Route path="learn/:courseId/:lessonId?" element={<Learn />} />
        <Route path="attempts/:id" element={<Attempt />} />
        <Route path="attempts/:id/review" element={<Review />} />
      </Route>
    </Routes>
  );
}
