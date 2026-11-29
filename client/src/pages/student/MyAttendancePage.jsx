import { useEffect, useState } from 'react';
import { CalendarCheck2, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';

const MyAttendancePage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAttendance = async () => {
      if (!user?.profile?._id) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get(`/attendance/student/${user.profile._id}`);
        setHistory(data);
      } catch (err) {
        showToast(extractErrorMessage(err, 'Failed to load your attendance'), 'error');
      } finally {
        setLoading(false);
      }
    };
    loadAttendance();
  }, [user, showToast]);

  if (loading) return <LoadingSpinner label="Loading your attendance summary..." />;
  if (!history) {
    return (
      <EmptyState
        icon={CalendarCheck2}
        title="No student profile linked"
        description="Contact an administrator to link your student academic record."
      />
    );
  }

  const { stats, records } = history;
  const chartData = [
    { name: 'Present', value: stats.present, color: '#10b981' },
    { name: 'Late', value: stats.late, color: '#f59e0b' },
    { name: 'Absent', value: stats.absent, color: '#f43f5e' },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">My Attendance</h2>
        <p className="text-sm text-slate-500 mt-1">
          Personal attendance percentage and status distribution
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Overall Rate" value={`${stats.percentage}%`} icon={CalendarCheck2} tone="indigo" />
        <StatCard title="Present Days" value={stats.present} icon={CheckCircle2} tone="emerald" />
        <StatCard title="Late Days" value={stats.late} icon={Clock} tone="amber" />
        <StatCard title="Absent Days" value={stats.absent} icon={XCircle} tone="rose" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5">
          <h3 className="text-base font-bold text-slate-900 mb-3">Status Distribution</h3>
          {chartData.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">No records available.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card lg:col-span-2 overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-base font-bold text-slate-900">Date-wise Attendance</h3>
          </div>
          {records.length === 0 ? (
            <p className="text-sm text-slate-500 p-8 text-center">No attendance entries recorded yet.</p>
          ) : (
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Class</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((rec) => (
                    <tr key={rec._id}>
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-800">
                        {rec.dateKey}
                      </td>
                      <td className="px-5 py-3 text-slate-700">
                        {rec.classId?.name} ({rec.classId?.code})
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={rec.status} />
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">{rec.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyAttendancePage;
