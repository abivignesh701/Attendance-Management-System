import { useCallback, useEffect, useState } from 'react';
import { History } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';

const AttendanceHistoryPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [records, setRecords] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    if (!user?.profile?._id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get(`/attendance/student/${user.profile._id}`, {
        params: {
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
      });
      const list = data.records || [];
      setRecords(statusFilter ? list.filter((r) => r.status === statusFilter) : list);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load attendance history'), 'error');
    } finally {
      setLoading(false);
    }
  }, [user, startDate, endDate, statusFilter, showToast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Attendance History</h2>
        <p className="text-sm text-slate-500 mt-1">
          Filter your complete attendance log by date range or status
        </p>
      </div>

      <div className="card p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="label-text">Start Date</label>
          <input
            type="date"
            className="input-field"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div>
          <label className="label-text">End Date</label>
          <input
            type="date"
            className="input-field"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div>
          <label className="label-text">Status</label>
          <select
            className="input-field"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
            <option value="Late">Late</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading attendance history..." />
      ) : records.length === 0 ? (
        <EmptyState
          icon={History}
          title="No attendance records found"
          description="Try clearing your date or status filters."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Class</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Marked By</th>
                  <th className="px-5 py-3.5">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-800">
                      {rec.dateKey}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {rec.classId?.name} ({rec.classId?.code})
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{rec.department?.name}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={rec.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{rec.markedBy?.name || 'Faculty'}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{rec.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceHistoryPage;
