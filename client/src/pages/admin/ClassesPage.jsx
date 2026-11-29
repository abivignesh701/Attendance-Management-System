import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2, Users } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';

const INITIAL_FORM = {
  name: '',
  code: '',
  departmentId: '',
  teacherId: '',
  semester: 1,
  academicYear: '2026-2027',
};

const ClassesPage = () => {
  const { showToast } = useToast();
  const [classes, setClasses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const [assignClass, setAssignClass] = useState(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [assigning, setAssigning] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [cRes, dRes, tRes, sRes] = await Promise.all([
        api.get('/classes'),
        api.get('/departments'),
        api.get('/teachers'),
        api.get('/students', { params: { limit: 200 } }),
      ]);
      setClasses(cRes.data.classes || []);
      setDepartments(dRes.data.departments || []);
      setTeachers(tRes.data.teachers || []);
      setAllStudents(sRes.data.students || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load classes'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...INITIAL_FORM, departmentId: departments[0]?._id || '' });
    setModalOpen(true);
  };

  const openEdit = (cls) => {
    setEditing(cls);
    setForm({
      name: cls.name,
      code: cls.code,
      departmentId: cls.department?._id || '',
      teacherId: cls.teacher?._id || '',
      semester: cls.semester || 1,
      academicYear: cls.academicYear || '2026-2027',
    });
    setModalOpen(true);
  };

  const openAssignModal = (cls) => {
    setAssignClass(cls);
    const currentIds = allStudents
      .filter((s) => s.classId?._id === cls._id)
      .map((s) => s._id);
    setSelectedStudentIds(currentIds);
  };

  const toggleStudentSelection = (id) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAssignStudents = async () => {
    if (!assignClass) return;
    setAssigning(true);
    try {
      await api.put(`/classes/${assignClass._id}/assign-students`, {
        studentIds: selectedStudentIds,
      });
      showToast('Students assigned to class successfully.');
      setAssignClass(null);
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to assign students'), 'error');
    } finally {
      setAssigning(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/classes/${editing._id}`, form);
        showToast('Class updated successfully.');
      } else {
        await api.post('/classes', form);
        showToast('Class created successfully.');
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save class'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/classes/${deleteTarget._id}`);
      showToast('Class deleted successfully.');
      setDeleteTarget(null);
      await loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to delete class'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading classes..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Classes</h2>
          <p className="text-sm text-slate-500 mt-1">
            Create classes, assign faculty, and enroll students
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Class
        </button>
      </div>

      {classes.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No classes configured"
          description="Create classes linked to departments and teachers."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {classes.map((cls) => (
            <div key={cls._id} className="card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                      {cls.code}
                    </span>
                    <h3 className="mt-2.5 text-base font-bold text-slate-900">{cls.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {cls.department?.name} · Sem {cls.semester} · {cls.academicYear}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(cls)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                      aria-label="Edit class"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cls)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label="Delete class"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p>
                    <span className="font-semibold text-slate-700">Teacher:</span>{' '}
                    {cls.teacher?.user?.name || 'Unassigned'}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-700">Enrolled Students:</span>{' '}
                    {cls.studentCount}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openAssignModal(cls)}
                className="btn-secondary w-full text-xs py-2"
              >
                <Users className="h-3.5 w-3.5" />
                Assign Students
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Class' : 'Create Class'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Class Name</label>
              <input
                type="text"
                className="input-field"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. CSE Semester 5 - A"
                required
              />
            </div>
            <div>
              <label className="label-text">Class Code</label>
              <input
                type="text"
                className="input-field uppercase"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. CSE5A"
                required
              />
            </div>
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
              <label className="label-text">Assigned Teacher</label>
              <select
                className="input-field"
                value={form.teacherId}
                onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
              >
                <option value="">Unassigned</option>
                {teachers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.user?.name} ({t.employeeId})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <label className="label-text">Academic Year</label>
              <input
                type="text"
                className="input-field"
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Class'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(assignClass)}
        onClose={() => setAssignClass(null)}
        title={`Assign Students — ${assignClass?.code}`}
        subtitle="Select students to enroll in this class"
      >
        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {allStudents.length === 0 ? (
            <p className="text-sm text-slate-500">No students available to assign.</p>
          ) : (
            allStudents.map((stu) => (
              <label
                key={stu._id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 hover:bg-slate-50 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedStudentIds.includes(stu._id)}
                    onChange={() => toggleStudentSelection(stu._id)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{stu.user?.name}</p>
                    <p className="text-xs text-slate-500">
                      {stu.rollNumber} · Current: {stu.classId?.code || 'Unassigned'}
                    </p>
                  </div>
                </div>
              </label>
            ))
          )}
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={() => setAssignClass(null)} className="btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleAssignStudents}
            disabled={assigning}
            className="btn-primary"
          >
            {assigning ? 'Assigning...' : `Assign (${selectedStudentIds.length})`}
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Class"
        message={`Delete class "${deleteTarget?.name}"? Associated attendance records for this class will also be removed.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default ClassesPage;
