import { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  GraduationCap,
  TrendingUp,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';

const AdminDashboard = () => {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/dashboard/admin');
        setData(res.data);
      } catch (err) {
        showToast(extractErrorMessage(err, 'Failed to load admin dashboard'), 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, [showToast]);

  if (loading) return <LoadingSpinner label="Loading admin analytics..." />;
  if (!data) return null;

  const { stats, monthlyTrends, classComparison } = data;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Admin Overview</h2>
        <p className="text-sm text-slate-500 mt-1">
          Institution-wide attendance metrics, trends, and class performance
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          subtitle={`${stats.totalDepartments} active departments`}
          icon={GraduationCap}
          tone="indigo"
        />
        <StatCard
          title="Total Teachers"
          value={stats.totalTeachers}
          subtitle="Assigned faculty members"
          icon={UserCheck}
          tone="sky"
        />
        <StatCard
          title="Total Classes"
          value={stats.totalClasses}
          subtitle={`Today's records: ${stats.today.total}`}
          icon={BookOpen}
          tone="amber"
        />
        <StatCard
          title="Overall Attendance"
          value={`${stats.overallPercentage}%`}
          subtitle={`${stats.presentCount} present · ${stats.lateCount} late · ${stats.absentCount} absent`}
          icon={TrendingUp}
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Today's Attendance"
          value={stats.today.total}
          subtitle={`Date: ${stats.today.date}`}
          icon={CalendarCheck2}
          tone="indigo"
        />
        <StatCard
          title="Total Present"
          value={stats.presentCount + stats.lateCount}
          subtitle={`${stats.presentCount} on-time · ${stats.lateCount} late`}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Total Absent"
          value={stats.absentCount}
          subtitle="Across all recorded sessions"
          icon={XCircle}
          tone="rose"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Monthly Attendance Trends</h3>
            <p className="text-xs text-slate-500">Attendance percentage and volume by month</p>
          </div>
          {monthlyTrends.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">No monthly attendance records yet.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#64748b" unit="%" />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="percentage"
                    name="Attendance %"
                    stroke="#4f46e5"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Class-wise Attendance Comparison</h3>
            <p className="text-xs text-slate-500">Present, Late, and Absent breakdown per class</p>
          </div>
          {classComparison.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">No class attendance data available.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="classCode" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="present" name="Present" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="late" name="Late" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="absent" name="Absent" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
