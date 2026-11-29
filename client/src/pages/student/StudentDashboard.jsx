import { useEffect, useState } from 'react';
import { CalendarCheck2, CheckCircle2, Clock, TrendingUp, XCircle } from 'lucide-react';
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
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';

const StudentDashboard = () => {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await api.get('/dashboard/student');
        setData(res.data);
      } catch (err) {
        showToast(extractErrorMessage(err, 'Failed to load student dashboard'), 'error');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [showToast]);

  if (loading) return <LoadingSpinner label="Loading your attendance overview..." />;
  if (!data) return null;

  const { student, stats, monthlySummary, recentAttendance } = data;

  return (
    <div className="space-y-6">
      <div className="card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white border-0">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
            Student Academic Profile
          </p>
          <h2 className="text-2xl font-bold mt-1">{student.user?.name}</h2>
          <p className="text-sm text-indigo-100 mt-0.5">
            Roll No: <span className="font-semibold text-white">{student.rollNumber}</span> ·{' '}
            {student.department?.name} · Class:{' '}
            <span className="font-semibold text-white">
              {student.classId ? `${student.classId.name} (${student.classId.code})` : 'Unassigned'}
            </span>
          </p>
        </div>
        <div className="rounded-xl bg-white/15 px-5 py-3 text-center backdrop-blur-sm">
          <p className="text-xs uppercase tracking-wider text-indigo-100">Attendance Rate</p>
          <p className="text-3xl font-extrabold">{stats.percentage}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Attendance %"
          value={`${stats.percentage}%`}
          subtitle={`${stats.total} total sessions`}
          icon={TrendingUp}
          tone="indigo"
        />
        <StatCard
          title="Present Days"
          value={stats.present}
          subtitle="Marked on time"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Absent Days"
          value={stats.absent}
          subtitle="Missed sessions"
          icon={XCircle}
          tone="rose"
        />
        <StatCard
          title="Late Days"
          value={stats.late}
          subtitle="Counted toward attended"
          icon={Clock}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-base font-bold text-slate-900 mb-4">Monthly Attendance Summary</h3>
          {monthlySummary.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">No attendance history yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySummary}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#64748b" />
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

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">Recent Attendance</h3>
            <CalendarCheck2 className="h-4 w-4 text-slate-400" />
          </div>
          {recentAttendance.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">No recent attendance records.</p>
          ) : (
            <div className="space-y-2.5">
              {recentAttendance.map((rec) => (
                <div
                  key={rec._id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-slate-800">{rec.dateKey}</p>
                    <p className="text-xs text-slate-500">
                      {rec.classId?.name} {rec.remarks ? `· ${rec.remarks}` : ''}
                    </p>
                  </div>
                  <StatusBadge status={rec.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
