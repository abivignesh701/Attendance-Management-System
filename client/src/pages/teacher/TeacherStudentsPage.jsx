import { useCallback, useEffect, useState } from 'react';
import { GraduationCap, Search } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

const TeacherStudentsPage = () => {
  const { showToast } = useToast();
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        api.get('/students', { params: { classId: classId || undefined, search: search || undefined } }),
        api.get('/classes'),
      ]);
      setStudents(sRes.data.students || []);
      setClasses(cRes.data.classes || []);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load students'), 'error');
    } finally {
      setLoading(false);
    }
  }, [classId, search, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingSpinner label="Loading class roster..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">My Students</h2>
        <p className="text-sm text-slate-500 mt-1">Students enrolled in your assigned classes</p>
      </div>

      <div className="card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            className="input-field pl-10"
            placeholder="Search by name, email, or roll number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input-field sm:w-64"
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
        >
          <option value="">All My Classes</option>
          {classes.map((c) => (
            <option key={c._id} value={c._id}>
              {c.code} - {c.name}
            </option>
          ))}
        </select>
      </div>

      {students.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No students found"
          description="No students are currently assigned to the selected class."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Roll Number</th>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Class</th>
                  <th className="px-5 py-3.5">Department</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((stu) => (
                  <tr key={stu._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                      {stu.rollNumber}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{stu.user?.name}</td>
                    <td className="px-5 py-3.5 text-slate-600">{stu.user?.email}</td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {stu.classId?.code}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{stu.department?.name}</td>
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

export default TeacherStudentsPage;
