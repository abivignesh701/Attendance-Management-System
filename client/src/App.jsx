import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, getHomeRouteForRole, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import StudentsPage from './pages/admin/StudentsPage';
import TeachersPage from './pages/admin/TeachersPage';
import DepartmentsPage from './pages/admin/DepartmentsPage';
import ClassesPage from './pages/admin/ClassesPage';
import UsersPage from './pages/admin/UsersPage';
import AttendanceOverviewPage from './pages/shared/AttendanceOverviewPage';
import ReportsPage from './pages/shared/ReportsPage';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherClassesPage from './pages/teacher/TeacherClassesPage';
import TeacherStudentsPage from './pages/teacher/TeacherStudentsPage';
import MarkAttendancePage from './pages/teacher/MarkAttendancePage';
import StudentDashboard from './pages/student/StudentDashboard';
import MyAttendancePage from './pages/student/MyAttendancePage';
import AttendanceHistoryPage from './pages/student/AttendanceHistoryPage';
import MonthlyStatsPage from './pages/student/MonthlyStatsPage';

const RootRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? getHomeRouteForRole(user.role) : '/login'} replace />;
};

const App = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="students" element={<StudentsPage />} />
              <Route path="teachers" element={<TeachersPage />} />
              <Route path="departments" element={<DepartmentsPage />} />
              <Route path="classes" element={<ClassesPage />} />
              <Route
                path="attendance"
                element={
                  <AttendanceOverviewPage
                    title="Attendance Overview"
                    subtitle="Monitor, filter, and correct attendance records across all classes"
                  />
                }
              />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="users" element={<UsersPage />} />
            </Route>

            {/* Teacher Routes */}
            <Route
              path="/teacher"
              element={
                <ProtectedRoute allowedRoles={['teacher']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<TeacherDashboard />} />
              <Route path="classes" element={<TeacherClassesPage />} />
              <Route path="students" element={<TeacherStudentsPage />} />
              <Route path="mark-attendance" element={<MarkAttendancePage />} />
              <Route
                path="history"
                element={
                  <AttendanceOverviewPage
                    title="Attendance History"
                    subtitle="Review and update previous attendance records for your assigned classes"
                  />
                }
              />
              <Route path="reports" element={<ReportsPage />} />
            </Route>

            {/* Student Routes */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<StudentDashboard />} />
              <Route path="attendance" element={<MyAttendancePage />} />
              <Route path="history" element={<AttendanceHistoryPage />} />
              <Route path="monthly-stats" element={<MonthlyStatsPage />} />
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
