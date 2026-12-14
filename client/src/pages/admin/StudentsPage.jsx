import { useCallback, useEffect, useState } from 'react';
import { Eye, GraduationCap, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import StatusBadge from '../../components/StatusBadge';

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  rollNumber: '',
  departmentId: '',
  classId: '',
  semester: 1,
  phone: '',
};

const StudentsPage = () => {
  const { showToast } = useToast();
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [detailTarget, setDetailTarget] = useState(null);
  const [detailStats, setDetailStats] = useState(null);
  const [sortBy, setSortBy] = useState('rollNumber');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const openDetails = async (stu) => {
    setDetailTarget(stu);
    setDetailStats(null);
    try {
      const { data } = await api.get(`/attendance/student/${stu._id}`);
      setDetailStats(data.stats);
    } catch {
      setDetailStats({ total: 0, present: 0, absent: 0, late: 0, percentage: 0 });
    }
  };

  const loadData = useCallback(async () => {
    try {
      const [sRes, dRes, cRes] = await Promise.all([
        api.get('/students', {
          params: {
            search: search || undefined,
            departmentId: deptFilter || undefined,
            classId: classFilter || undefined,
          },
        }),
        api.get('/departments'),
        api.get('/classes'),
      ]);
      setStudents(sRes.data.students || []);
      setDepartments(dRes.data.departments || []);
      setClasses(cRes.data.classes || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load students'), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, deptFilter, classFilter, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...INITIAL_FORM,
      departmentId: departments[0]?._id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (stu) => {
    setEditing(stu);
    setForm({
      name: stu.user?.name || '',
      email: stu.user?.email || '',
      password: '',
      rollNumber: stu.rollNumber,
      departmentId: stu.department?._id || '',
      classId: stu.classId?._id || '',
      semester: stu.semester || 1,
      phone: stu.phone || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.classId) payload.classId = null;
      if (editing) {
        if (!payload.password) delete payload.password;
        await api.put(`/students/${editing._id}`, payload);
        showToast('Student updated successfully.');
      } else {
        await api.post('/students', payload);
        showToast('Student created successfully.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save student'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/students/${deleteTarget._id}`);
      showToast('Student deleted successfully.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete student'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading students..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Students</h2>
          <p className="text-sm text-slate-500 mt-1">
            Add, edit, delete, and assign students to classes
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Student
        </button>
      </div>

      <div className="card p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            className="input-field pl-10"
            placeholder="Search name, email, or roll number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-field"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name} ({d.code})
            </option>
          ))}
        </select>
        <select
          className="input-field"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name} ({c.code})
            </option>
          ))}
        </select>
        <select
          className="input-field"
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value);
            setPage(1);
          }}
        >
          <option value="rollNumber">Sort: Roll Number</option>
          <option value="name">Sort: Student Name</option>
        </select>
      </div>

      {students.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No students found"
          description="Try adjusting your filters or add a new student record."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Roll Number</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Class</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {(() => {
                  const sorted = [...students].sort((a, b) =>
                    sortBy === 'name'
                      ? (a.user?.name || '').localeCompare(b.user?.name || '')
                      : a.rollNumber.localeCompare(b.rollNumber)
                  );
                  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
                  const safePage = Math.min(page, totalPages);
                  const paged = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
                  return paged.map((stu) => (
                  <tr key={stu._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{stu.user?.name}</p>
                      <p className="text-xs text-slate-500">{stu.user?.email}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                      {stu.rollNumber}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {stu.department?.name} ({stu.department?.code})
                    </td>
                    <td className="px-5 py-3.5">
                      {stu.classId ? (
                        <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                          {stu.classId.code}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={stu.user?.isActive ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openDetails(stu)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          aria-label="View student details"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(stu)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          aria-label="Edit student"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(stu)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete student"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ));
                })()}
              </tbody>
            </table>
          </div>
          {students.length > PAGE_SIZE && (
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-600">
              <span>
                Showing {(Math.min(page, Math.ceil(students.length / PAGE_SIZE)) - 1) * PAGE_SIZE + 1}–
                {Math.min(page * PAGE_SIZE, students.length)} of {students.length} students
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn-secondary px-3 py-1 text-xs"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span className="font-semibold">
                  Page {Math.min(page, Math.ceil(students.length / PAGE_SIZE))} of {Math.ceil(students.length / PAGE_SIZE)}
                </span>
                <button
                  type="button"
                  className="btn-secondary px-3 py-1 text-xs"
                  disabled={page >= Math.ceil(students.length / PAGE_SIZE)}
                  onClick={() => setPage((p) => Math.min(Math.ceil(students.length / PAGE_SIZE), p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Student' : 'Add New Student'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Full Name</label>
              <input
                type="text"
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label-text">Roll Number</label>
              <input
                type="text"
                className="input-field uppercase"
                value={form.rollNumber}
                onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <label className="label-text">Email Address</label>
            <input
              type="email"
              className="input-field"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Department</label>
              <select
                className="input-field"
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                required
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Class</label>
              <select
                className="input-field"
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value })}
              >
                <option value="">Unassigned</option>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Semester</label>
              <input
                type="number"
                min={1}
                max={12}
                className="input-field"
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label-text">Phone</label>
              <input
                type="text"
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">
                Password {editing && <span className="font-normal lowercase">(optional)</span>}
              </label>
              <input
                type="password"
                className="input-field"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                minLength={editing ? 0 : 6}
                required={!editing}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Student'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="Student Profile & Attendance Summary"
      >
        {detailTarget && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-bold text-slate-900">{detailTarget.user?.name}</h4>
                <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md">
                  {detailTarget.rollNumber}
                </span>
              </div>
              <p className="text-xs text-slate-600">{detailTarget.user?.email}</p>
              <p className="text-xs text-slate-600">
                Department: <span className="font-semibold text-slate-800">{detailTarget.department?.name}</span> · Semester {detailTarget.semester}
              </p>
              <p className="text-xs text-slate-600">
                Class: <span className="font-semibold text-slate-800">{detailTarget.classId ? `${detailTarget.classId.name} (${detailTarget.classId.code})` : 'Unassigned'}</span>
              </p>
              {detailTarget.phone && (
                <p className="text-xs text-slate-600">Phone: {detailTarget.phone}</p>
              )}
            </div>

            {detailStats ? (
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <p className="text-[11px] uppercase text-slate-500 font-semibold">Rate</p>
                  <p className="text-lg font-bold text-indigo-600">{detailStats.percentage}%</p>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <p className="text-[11px] uppercase text-slate-500 font-semibold">Present</p>
                  <p className="text-lg font-bold text-emerald-600">{detailStats.present}</p>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <p className="text-[11px] uppercase text-slate-500 font-semibold">Late</p>
                  <p className="text-lg font-bold text-amber-600">{detailStats.late}</p>
                </div>
                <div className="rounded-lg border border-slate-200 p-2.5">
                  <p className="text-[11px] uppercase text-slate-500 font-semibold">Absent</p>
                  <p className="text-lg font-bold text-rose-600">{detailStats.absent}</p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 text-center py-3">Loading attendance summary...</p>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Student"
        message={`Delete student "${deleteTarget?.user?.name}" (${deleteTarget?.rollNumber})? All their attendance records will be deleted.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default StudentsPage;
