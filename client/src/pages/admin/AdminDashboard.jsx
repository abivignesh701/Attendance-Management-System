import { useEffect, useState } from 'react';
import {
  BookOpen,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  GraduationCap,
  TrendingUp,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';

const PIE_COLORS = ['#10b981', '#f43f5e', '#f59e0b'];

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

  const { stats, monthlyTrends = [], classComparison = [], departmentComparison = [] } = data;

  const distributionData = [
    { name: 'Present', value: stats.presentCount },
    { name: 'Absent', value: stats.absentCount },
    { name: 'Late', value: stats.lateCount },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Admin Overview</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Institution-wide attendance metrics, department comparisons, and class performance
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm">
          <CalendarCheck2 className="h-3.5 w-3.5 text-indigo-600" />
          Today: {stats.today.date}
        </span>
      </div>

      {/* Row 1: Core Entity Counts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          subtitle="Enrolled across all classes"
          icon={GraduationCap}
          tone="indigo"
        />
        <StatCard
          title="Total Teachers"
          value={stats.totalTeachers}
          subtitle="Active faculty members"
          icon={UserCheck}
          tone="sky"
        />
        <StatCard
          title="Total Departments"
          value={stats.totalDepartments}
          subtitle="Academic departments"
          icon={Building2}
          tone="amber"
        />
        <StatCard
          title="Total Classes"
          value={stats.totalClasses}
          subtitle={`Overall rate: ${stats.overallPercentage}%`}
          icon={BookOpen}
          tone="emerald"
        />
      </div>

      {/* Row 2: Today & Status Counts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Today's Attendance %"
          value={stats.today.total > 0 ? `${stats.today.percentage}%` : 'N/A'}
          subtitle={`${stats.today.total} records marked today`}
          icon={TrendingUp}
          tone="indigo"
        />
        <StatCard
          title="Present Students"
          value={stats.today.total > 0 ? stats.today.present : stats.presentCount}
          subtitle={stats.today.total > 0 ? 'Marked present today' : 'Total present across sessions'}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Absent Students"
          value={stats.today.total > 0 ? stats.today.absent : stats.absentCount}
          subtitle={stats.today.total > 0 ? 'Marked absent today' : 'Total absent across sessions'}
          icon={XCircle}
          tone="rose"
        />
        <StatCard
          title="Late Students"
          value={stats.today.total > 0 ? stats.today.late : stats.lateCount}
          subtitle="Late counts as attended in %"
          icon={Clock}
          tone="amber"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Monthly Attendance Trend</h3>
            <p className="text-xs text-slate-500">Attendance percentage across recorded months</p>
          </div>
          {monthlyTrends.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">No attendance data yet.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrends}>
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
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Department-Wise Attendance Comparison</h3>
            <p className="text-xs text-slate-500">Attendance percentage by academic department</p>
          </div>
          {departmentComparison.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">No department data yet.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="departmentCode" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="percentage" name="Attendance %" fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Present vs Absent Distribution</h3>
            <p className="text-xs text-slate-500">Overall status breakdown ({stats.totalRecords} records)</p>
          </div>
          {distributionData.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">No records available.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {distributionData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5 lg:col-span-2">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Class-Wise Attendance Statistics</h3>
            <p className="text-xs text-slate-500">Present, Late, and Absent counts by class section</p>
          </div>
          {classComparison.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">No class statistics available.</p>
          ) : (
            <div className="h-64">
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
