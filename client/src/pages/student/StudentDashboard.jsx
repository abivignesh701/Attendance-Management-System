import { useEffect, useState } from 'react';
import { AlertTriangle, CalendarCheck2, CheckCircle2, Clock, Target, TrendingUp, XCircle } from 'lucide-react';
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
  const [targetPct, setTargetPct] = useState(75);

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

      {/* Attendance Insights & Target Calculator */}
      <div className="card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Attendance Insights &amp; Target Planner</h3>
              <p className="text-xs text-slate-500">
                Calculate how many consecutive classes you need to attend to reach your goal
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="targetPct" className="text-xs font-semibold text-slate-600">
              Target %:
            </label>
            <select
              id="targetPct"
              value={targetPct}
              onChange={(e) => setTargetPct(Number(e.target.value))}
              className="input-field w-24 py-1.5 text-xs font-semibold"
            >
              <option value={75}>75%</option>
              <option value={80}>80%</option>
              <option value={85}>85%</option>
              <option value={90}>90%</option>
              <option value={100}>100%</option>
            </select>
          </div>
        </div>

        {(() => {
          const attended = stats.attended ?? stats.present + stats.late;
          const total = stats.total || 0;
          const isLow = stats.percentage < 75;

          let insightNode;
          if (total === 0) {
            insightNode = (
              <p className="text-sm text-slate-600">No conducted classes recorded yet to compute projections.</p>
            );
          } else if (targetPct === 100 && stats.absent > 0) {
            insightNode = (
              <p className="text-sm text-amber-800">
                A <strong>100%</strong> attendance rate is no longer mathematically achievable because you have{' '}
                <strong>{stats.absent}</strong> recorded absence(s).
              </p>
            );
          } else if (stats.percentage >= targetPct) {
            const buffer = Math.floor((100 * attended - targetPct * total) / targetPct);
            insightNode = (
              <p className="text-sm text-emerald-800">
                You are currently <strong>on track</strong> at <strong>{stats.percentage}%</strong> (target: {targetPct}%).{' '}
                {buffer > 0
                  ? `You can miss up to ${buffer} upcoming class(es) and still remain at or above ${targetPct}%.`
                  : `Attend your next class to build a buffer above ${targetPct}%.`}
              </p>
            );
          } else {
            const needed = Math.ceil((targetPct * total - 100 * attended) / (100 - targetPct));
            insightNode = (
              <p className="text-sm text-rose-800">
                You need to attend <strong>{needed} consecutive class(es)</strong> without any absences to reach{' '}
                <strong>{targetPct}%</strong> (currently {attended}/{total} = {stats.percentage}%).
              </p>
            );
          }

          return (
            <div className="space-y-3">
              {isLow && (
                <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                  <div>
                    <span className="font-semibold">Low Attendance Warning:</span> Your current attendance (
                    {stats.percentage}%) is below the 75% institutional threshold.
                  </div>
                </div>
              )}
              <div
                className={`rounded-lg border px-4 py-3 ${
                  stats.percentage >= targetPct
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-amber-200 bg-amber-50/70'
                }`}
              >
                {insightNode}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default StudentDashboard;
