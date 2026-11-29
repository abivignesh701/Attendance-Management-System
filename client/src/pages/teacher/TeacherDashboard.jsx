import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarCheck2, GraduationCap, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';

const TeacherDashboard = () => {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await api.get('/dashboard/teacher');
        setData(res.data);
      } catch (err) {
        showToast(extractErrorMessage(err, 'Failed to load teacher dashboard'), 'error');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [showToast]);

  if (loading) return <LoadingSpinner label="Loading teacher dashboard..." />;
  if (!data) return null;

  const { stats, classBreakdown, classes } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Faculty Dashboard</h2>
          <p className="text-sm text-slate-500 mt-1">
            Monitor assigned classes and mark daily student attendance
          </p>
        </div>
        <Link to="/teacher/mark-attendance" className="btn-primary">
          <CalendarCheck2 className="h-4 w-4" />
          Mark Attendance
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Assigned Classes" value={stats.assignedClasses} icon={BookOpen} tone="indigo" />
        <StatCard title="Enrolled Students" value={stats.totalStudents} icon={GraduationCap} tone="sky" />
        <StatCard
          title="Today's Submissions"
          value={stats.today.total}
          subtitle={`Date: ${stats.today.date}`}
          icon={CalendarCheck2}
          tone="amber"
        />
        <StatCard
          title="Class Attendance %"
          value={`${stats.overallPercentage}%`}
          subtitle={`${stats.presentCount} present · ${stats.lateCount} late · ${stats.absentCount} absent`}
          icon={TrendingUp}
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-base font-bold text-slate-900 mb-4">Class Attendance Percentages</h3>
          {classBreakdown.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">No attendance recorded yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="classCode" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="percentage" name="Attendance %" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="text-base font-bold text-slate-900 mb-4">My Assigned Classes</h3>
          {classes.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">No classes assigned to you yet.</p>
          ) : (
            <div className="space-y-3">
              {classes.map((c) => {
                const metrics = classBreakdown.find((b) => String(b.classId) === String(c._id));
                return (
                  <div
                    key={c._id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">
                        {c.name} ({c.code})
                      </p>
                      <p className="text-xs text-slate-500">
                        {c.department?.name} · Semester {c.semester}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                        {metrics ? `${metrics.percentage}%` : 'No data'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
