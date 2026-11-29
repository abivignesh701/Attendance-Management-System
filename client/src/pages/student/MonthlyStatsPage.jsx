import { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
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
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

const MonthlyStatsPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [monthly, setMonthly] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMonthly = async () => {
      if (!user?.profile?._id) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get(`/attendance/student/${user.profile._id}`);
        setMonthly(data.monthlySummary || []);
      } catch (err) {
        showToast(extractErrorMessage(err, 'Failed to load monthly statistics'), 'error');
      } finally {
        setLoading(false);
      }
    };
    loadMonthly();
  }, [user, showToast]);

  if (loading) return <LoadingSpinner label="Loading monthly statistics..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Monthly Statistics</h2>
        <p className="text-sm text-slate-500 mt-1">
          Month-by-month breakdown of your attendance consistency
        </p>
      </div>

      {monthly.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No monthly statistics yet"
          description="Once attendance is marked for your classes, your monthly trends will appear here."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card p-5">
              <h3 className="text-base font-bold text-slate-900 mb-4">Attendance % by Month</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#64748b" />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} stroke="#64748b" />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="percentage"
                      name="Attendance %"
                      stroke="#4f46e5"
                      strokeWidth={3}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h3 className="text-base font-bold text-slate-900 mb-4">Monthly Day Counts</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly}>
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
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Month</th>
                    <th className="px-5 py-3.5">Total Days</th>
                    <th className="px-5 py-3.5">Present</th>
                    <th className="px-5 py-3.5">Late</th>
                    <th className="px-5 py-3.5">Absent</th>
                    <th className="px-5 py-3.5 text-right">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monthly.map((m) => (
                    <tr key={m.month} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-800">
                        {m.month}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{m.total}</td>
                      <td className="px-5 py-3.5 text-emerald-700 font-medium">{m.present}</td>
                      <td className="px-5 py-3.5 text-amber-700 font-medium">{m.late}</td>
                      <td className="px-5 py-3.5 text-rose-700 font-medium">{m.absent}</td>
                      <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                        {m.percentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default MonthlyStatsPage;
