import { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, Pencil } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';

const AttendanceOverviewPage = ({
  title = 'Attendance Overview',
  subtitle = 'Inspect, filter, and update attendance records',
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [records, setRecords] = useState([]);
  const [classes, setClasses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    classId: '',
    departmentId: '',
    studentId: '',
    status: '',
    page: 1,
  });
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ status: 'Present', remarks: '' });
  const [saving, setSaving] = useState(false);

  const loadMetadata = useCallback(async () => {
    try {
      const reqs = [api.get('/classes'), api.get('/students', { params: { limit: 200 } })];
      if (isAdmin) reqs.push(api.get('/departments'));
      const [cRes, sRes, dRes] = await Promise.all(reqs);
      setClasses(cRes.data.classes || []);
      setStudents(sRes.data.students || []);
      if (dRes) setDepartments(dRes.data.departments || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load filters'), 'error');
    }
  }, [isAdmin, showToast]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: filters.page,
        limit: 25,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
        classId: filters.classId || undefined,
        departmentId: filters.departmentId || undefined,
        studentId: filters.studentId || undefined,
        status: filters.status || undefined,
      };
      const { data } = await api.get('/attendance', { params });
      setRecords(data.records || []);
      setPagination({ total: data.total || 0, page: data.page || 1, pages: data.pages || 1 });
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load attendance records'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, showToast]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const openEdit = (rec) => {
    setEditing(rec);
    setEditForm({ status: rec.status, remarks: rec.remarks || '' });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api.put(`/attendance/${editing._id}`, editForm);
      showToast('Attendance record updated.');
      setEditing(null);
      await loadRecords();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update attendance'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
      </div>

      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div>
          <label className="label-text">From Date</label>
          <input
            type="date"
            className="input-field"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })}
          />
        </div>
        <div>
          <label className="label-text">To Date</label>
          <input
            type="date"
            className="input-field"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value, page: 1 })}
          />
        </div>
        {isAdmin && (
          <div>
            <label className="label-text">Department</label>
            <select
              className="input-field"
              value={filters.departmentId}
              onChange={(e) => setFilters({ ...filters, departmentId: e.target.value, page: 1 })}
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
            onChange={(e) => setFilters({ ...filters, classId: e.target.value, page: 1 })}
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
            onChange={(e) => setFilters({ ...filters, studentId: e.target.value, page: 1 })}
          >
            <option value="">All Students</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>
                {s.rollNumber} - {s.user?.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-text">Status</label>
          <select
            className="input-field"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
          >
            <option value="">All Statuses</option>
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
            <option value="Late">Late</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading attendance records..." />
      ) : records.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No attendance records found"
          description="Try widening your date range or clearing filters."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Class</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Remarks</th>
                  <th className="px-5 py-3.5">Marked By</th>
                  <th className="px-5 py-3.5 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{rec.dateKey}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{rec.student?.user?.name}</p>
                      <p className="text-xs text-slate-500">{rec.student?.rollNumber}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {rec.classId?.code} · {rec.department?.code}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={rec.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 max-w-xs truncate">
                      {rec.remarks || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{rec.markedBy?.name || 'System'}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(rec)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        aria-label="Edit attendance"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 bg-slate-50/50 text-xs text-slate-600">
            <span>
              Showing page {pagination.page} of {pagination.pages} ({pagination.total} records)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-secondary py-1 px-3 text-xs"
                disabled={pagination.page <= 1}
                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-secondary py-1 px-3 text-xs"
                disabled={pagination.page >= pagination.pages}
                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Update Attendance Record"
        subtitle={`${editing?.student?.user?.name} (${editing?.student?.rollNumber}) on ${editing?.dateKey}`}
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="label-text">Attendance Status</label>
            <select
              className="input-field"
              value={editForm.status}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
            >
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Late">Late</option>
            </select>
          </div>
          <div>
            <label className="label-text">Remarks</label>
            <input
              type="text"
              className="input-field"
              value={editForm.remarks}
              onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
              placeholder="Optional note for correction"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setEditing(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Updating...' : 'Save Correction'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AttendanceOverviewPage;
