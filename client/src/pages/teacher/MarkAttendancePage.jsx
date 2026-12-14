import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarCheck2, CheckCircle2, Info } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { getLocalDateKey } from '../../data/mockData';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';

const STATUS_OPTIONS = ['Present', 'Absent', 'Late'];

const MarkAttendancePage = () => {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialClassId = searchParams.get('classId') || '';

  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState(initialClassId);
  const [date, setDate] = useState(() => getLocalDateKey());

  const [students, setStudents] = useState([]);
  const [existingRecords, setExistingRecords] = useState([]);
  const [draft, setDraft] = useState({});
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    const loadClasses = async () => {
      try {
        const { data } = await api.get('/classes');
        const list = data.classes || [];
        setClasses(list);
        if (!initialClassId && list.length > 0) {
          setClassId(list[0]._id);
        }
      } catch (err) {
        showToast(extractErrorMessage(err, 'Failed to load classes'), 'error');
      } finally {
        setLoadingClasses(false);
      }
    };
    loadClasses();
  }, [initialClassId, showToast]);

  const loadRosterAndExisting = useCallback(async () => {
    if (!classId || !date) return;
    setLoadingRoster(true);
    try {
      const [stuRes, attRes] = await Promise.all([
        api.get('/students', { params: { classId, limit: 200 } }),
        api.get('/attendance', { params: { classId, date, limit: 200 } }),
      ]);
      const studentList = stuRes.data.students || [];
      const existing = attRes.data.records || [];
      setStudents(studentList);
      setExistingRecords(existing);

      const initialDraft = {};
      for (const stu of studentList) {
        const found = existing.find((r) => r.student?._id === stu._id);
        initialDraft[stu._id] = {
          attendanceId: found?._id || null,
          status: found?.status || 'Present',
          remarks: found?.remarks || '',
        };
      }
      setDraft(initialDraft);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load class roster'), 'error');
    } finally {
      setLoadingRoster(false);
    }
  }, [classId, date, showToast]);

  useEffect(() => {
    loadRosterAndExisting();
  }, [loadRosterAndExisting]);

  const setAllStatus = (status) => {
    setDraft((prev) => {
      const next = { ...prev };
      for (const stu of students) {
        next[stu._id] = { ...next[stu._id], status };
      }
      return next;
    });
  };

  const handleSubmitNew = (e) => {
    e.preventDefault();
    if (!classId || students.length === 0) return;

    const unmarked = students.filter((s) => !draft[s._id]?.attendanceId);
    if (unmarked.length === 0) {
      showToast('Attendance for all students on this date is already marked.', 'info');
      return;
    }
    setConfirmOpen(true);
  };

  const confirmSubmitAttendance = async () => {
    const unmarked = students.filter((s) => !draft[s._id]?.attendanceId);
    if (unmarked.length === 0) return;

    setSubmitting(true);
    try {
      await api.post('/attendance', {
        classId,
        date,
        records: unmarked.map((s) => ({
          studentId: s._id,
          status: draft[s._id]?.status || 'Present',
          remarks: draft[s._id]?.remarks || '',
        })),
      });
      setConfirmOpen(false);
      showToast(`Attendance saved for ${unmarked.length} student(s).`);
      await loadRosterAndExisting();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to submit attendance'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateSingle = async (studentId) => {
    const item = draft[studentId];
    if (!item?.attendanceId) return;
    try {
      await api.put(`/attendance/${item.attendanceId}`, {
        status: item.status,
        remarks: item.remarks,
      });
      showToast('Attendance updated.');
      await loadRosterAndExisting();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update record'), 'error');
    }
  };

  if (loadingClasses) return <LoadingSpinner label="Loading classes..." />;

  const hasUnmarked = students.some((s) => !draft[s._id]?.attendanceId);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Mark Attendance</h2>
        <p className="text-sm text-slate-500 mt-1">
          Select a class and date to record or update student attendance
        </p>
      </div>

      <div className="card p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div>
          <label className="label-text">Class</label>
          <select
            className="input-field"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
          >
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.code} - {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-text">Attendance Date</label>
          <input
            type="date"
            className="input-field"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <button
            type="button"
            onClick={() => setAllStatus('Present')}
            className="btn-secondary text-xs py-2"
            disabled={students.length === 0}
          >
            Mark All Present
          </button>
          <button
            type="button"
            onClick={() => setAllStatus('Absent')}
            className="btn-secondary text-xs py-2"
            disabled={students.length === 0}
          >
            Mark All Absent
          </button>
        </div>
      </div>

      {existingRecords.length > 0 && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 flex items-center gap-3 text-sm text-indigo-800">
          <Info className="h-5 w-5 shrink-0 text-indigo-600" />
          <span>
            {existingRecords.length} record(s) already exist for <strong>{date}</strong>. Duplicate
            submissions are blocked; use the row <strong>Update</strong> button to make authorized
            corrections.
          </span>
        </div>
      )}

      {loadingRoster ? (
        <LoadingSpinner label="Loading student roster..." />
      ) : classes.length === 0 ? (
        <EmptyState
          icon={CalendarCheck2}
          title="No assigned classes"
          description="You need at least one assigned class to mark attendance."
        />
      ) : students.length === 0 ? (
        <EmptyState
          icon={CalendarCheck2}
          title="No students enrolled"
          description="No students are assigned to the selected class yet."
        />
      ) : (
        <form onSubmit={handleSubmitNew} className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Roll Number</th>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Remarks</th>
                  <th className="px-5 py-3.5 text-right">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((stu) => {
                  const row = draft[stu._id] || { status: 'Present', remarks: '' };
                  const isSaved = Boolean(row.attendanceId);
                  return (
                    <tr key={stu._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                        {stu.rollNumber}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{stu.user?.name}</p>
                        <p className="text-xs text-slate-500">{stu.user?.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                          {STATUS_OPTIONS.map((opt) => {
                            const active = row.status === opt;
                            const activeStyle =
                              opt === 'Present'
                                ? 'bg-emerald-600 text-white'
                                : opt === 'Absent'
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-amber-500 text-white';
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    [stu._id]: { ...prev[stu._id], status: opt },
                                  }))
                                }
                                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                                  active ? activeStyle : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <input
                          type="text"
                          className="input-field py-1.5 text-xs"
                          placeholder="Optional remarks..."
                          value={row.remarks}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              [stu._id]: { ...prev[stu._id], remarks: e.target.value },
                            }))
                          }
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {isSaved ? (
                          <div className="inline-flex items-center gap-2">
                            <StatusBadge status={row.status} />
                            <button
                              type="button"
                              onClick={() => handleUpdateSingle(stu._id)}
                              className="btn-secondary py-1 px-2.5 text-xs"
                            >
                              Update
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-slate-400">Pending</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {hasUnmarked && (
            <div className="flex justify-end border-t border-slate-200 bg-slate-50/70 px-5 py-4">
              <button type="submit" disabled={submitting} className="btn-primary">
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit Attendance'}
              </button>
            </div>
          )}
        </form>
      )}

      <ConfirmDialog
        open={confirmOpen}
        variant="primary"
        title="Confirm Attendance Submission"
        message={`Submit attendance for ${students.filter((s) => !draft[s._id]?.attendanceId).length} student(s) on ${date}?`}
        confirmLabel="Confirm & Submit"
        loading={submitting}
        onConfirm={confirmSubmitAttendance}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};

export default MarkAttendancePage;
