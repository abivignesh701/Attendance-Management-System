import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatCard from '../../components/StatCard';
import EmptyState from '../../components/EmptyState';

const ReportsPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [report, setReport] = useState(null);
  const [classes, setClasses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    departmentId: '',
    classId: '',
    studentId: '',
  });

  const loadMetadata = useCallback(async () => {
    try {
      const reqs = [api.get('/classes'), api.get('/students', { params: { limit: 200 } })];
      if (isAdmin) reqs.push(api.get('/departments'));
      const [cRes, sRes, dRes] = await Promise.all(reqs);
      setClasses(cRes.data.classes || []);
      setStudents(sRes.data.students || []);
      if (dRes) setDepartments(dRes.data.departments || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load report filters'), 'error');
    }
  }, [isAdmin, showToast]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/attendance/reports', {
        params: {
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          departmentId: filters.departmentId || undefined,
          classId: filters.classId || undefined,
          studentId: filters.studentId || undefined,
        },
      });
      setReport(data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to generate attendance report'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, showToast]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get('/attendance/reports', {
        params: {
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          departmentId: filters.departmentId || undefined,
          classId: filters.classId || undefined,
          studentId: filters.studentId || undefined,
          format: 'csv',
        },
        responseType: 'blob',
      });

      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `attendance-report-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('CSV report downloaded.');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to export CSV'), 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Attendance Reports</h2>
          <p className="text-sm text-slate-500 mt-1">
            Filter summaries by date range, department, class, or student and export CSV
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={exporting || !report || report.summary.total === 0}
          className="btn-primary"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="label-text">Start Date</label>
          <input
            type="date"
            className="input-field"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          />
        </div>
        <div>
          <label className="label-text">End Date</label>
          <input
            type="date"
            className="input-field"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          />
        </div>
        {isAdmin && (
          <div>
            <label className="label-text">Department</label>
            <select
              className="input-field"
              value={filters.departmentId}
              onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.code} - {d.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="label-text">Class</label>
          <select
            className="input-field"
            value={filters.classId}
            onChange={(e) => setFilters({ ...filters, classId: e.target.value })}
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.code} - {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-text">Student</label>
          <select
            className="input-field"
            value={filters.studentId}
            onChange={(e) => setFilters({ ...filters, studentId: e.target.value })}
          >
            <option value="">All Students</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>
                {s.rollNumber} - {s.user?.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Generating report..." />
      ) : !report || report.summary.total === 0 ? (
        <EmptyState
          icon={FileSpreadsheet}
          title="No matching attendance data"
          description="Adjust your filters to generate a report."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Attendance Rate" value={`${report.summary.percentage}%`} tone="indigo" />
            <StatCard title="Total Records" value={report.summary.total} tone="sky" />
            <StatCard
              title="Present / Late"
              value={`${report.summary.present} / ${report.summary.late}`}
              tone="emerald"
            />
            <StatCard title="Absent" value={report.summary.absent} tone="rose" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h3 className="text-base font-bold text-slate-900">Class-wise Summary</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3">Present</th>
                      <th className="px-4 py-3">Late</th>
                      <th className="px-4 py-3">Absent</th>
                      <th className="px-4 py-3 text-right">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.classBreakdown.map((row) => (
                      <tr key={row.classId}>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {row.className} ({row.classCode})
                        </td>
                        <td className="px-4 py-3 text-emerald-700 font-medium">{row.present}</td>
                        <td className="px-4 py-3 text-amber-700 font-medium">{row.late}</td>
                        <td className="px-4 py-3 text-rose-700 font-medium">{row.absent}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900">
                          {row.percentage}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h3 className="text-base font-bold text-slate-900">Monthly Summary</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <th className="px-4 py-3">Month</th>
                      <th className="px-4 py-3">Present</th>
                      <th className="px-4 py-3">Late</th>
                      <th className="px-4 py-3">Absent</th>
                      <th className="px-4 py-3 text-right">Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.monthlySummary.map((m) => (
                      <tr key={m.month}>
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                          {m.month}
                        </td>
                        <td className="px-4 py-3 text-emerald-700 font-medium">{m.present}</td>
                        <td className="px-4 py-3 text-amber-700 font-medium">{m.late}</td>
                        <td className="px-4 py-3 text-rose-700 font-medium">{m.absent}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900">
                          {m.percentage}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {isAdmin && report.departmentBreakdown?.length > 0 && (
            <div className="card overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h3 className="text-base font-bold text-slate-900">Department-Wise Breakdown</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3">Present</th>
                      <th className="px-5 py-3">Late</th>
                      <th className="px-5 py-3">Absent</th>
                      <th className="px-5 py-3 text-right">Attendance %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.departmentBreakdown.map((d) => (
                      <tr key={d.departmentId}>
                        <td className="px-5 py-3 font-semibold text-slate-900">
                          {d.departmentName} ({d.departmentCode})
                        </td>
                        <td className="px-5 py-3 text-emerald-700 font-medium">{d.present}</td>
                        <td className="px-5 py-3 text-amber-700 font-medium">{d.late}</td>
                        <td className="px-5 py-3 text-rose-700 font-medium">{d.absent}</td>
                        <td className="px-5 py-3 text-right font-bold text-slate-900">{d.percentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="card overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Individual Student Reports</h3>
              <span className="text-xs text-slate-500">Below 75% highlighted in red</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <th className="px-5 py-3">Roll Number</th>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3">Class</th>
                    <th className="px-5 py-3">Present</th>
                    <th className="px-5 py-3">Late</th>
                    <th className="px-5 py-3">Absent</th>
                    <th className="px-5 py-3 text-right">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.studentBreakdown.map((s) => (
                    <tr key={s.studentId} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-700">
                        {s.rollNumber}
                      </td>
                      <td className="px-5 py-3 font-semibold text-slate-900">{s.name}</td>
                      <td className="px-5 py-3 text-slate-600">{s.className}</td>
                      <td className="px-5 py-3 text-emerald-700 font-medium">{s.present}</td>
                      <td className="px-5 py-3 text-amber-700 font-medium">{s.late}</td>
                      <td className="px-5 py-3 text-rose-700 font-medium">{s.absent}</td>
                      <td className="px-5 py-3 text-right font-bold text-slate-900">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs ${
                            s.percentage >= 75
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {s.percentage}%
                        </span>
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

export default ReportsPage;
