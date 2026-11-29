import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarCheck2 } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';

const TeacherClassesPage = () => {
  const { showToast } = useToast();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadClasses = async () => {
      try {
        const { data } = await api.get('/classes');
        setClasses(data.classes || []);
      } catch (err) {
        showToast(extractErrorMessage(err, 'Failed to load assigned classes'), 'error');
      } finally {
        setLoading(false);
      }
    };
    loadClasses();
  }, [showToast]);

  if (loading) return <LoadingSpinner label="Loading assigned classes..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">My Classes</h2>
        <p className="text-sm text-slate-500 mt-1">Classes assigned to your teaching schedule</p>
      </div>

      {classes.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No assigned classes"
          description="Ask an administrator to assign classes to your faculty profile."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {classes.map((cls) => (
            <div key={cls._id} className="card p-5 flex flex-col justify-between gap-4">
              <div>
                <span className="inline-flex rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">
                  {cls.code}
                </span>
                <h3 className="mt-2.5 text-base font-bold text-slate-900">{cls.name}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {cls.department?.name} · Semester {cls.semester}
                </p>
                <p className="mt-3 text-sm font-medium text-slate-700">
                  Enrolled Students: <span className="font-bold">{cls.studentCount}</span>
                </p>
              </div>
              <Link
                to={`/teacher/mark-attendance?classId=${cls._id}`}
                className="btn-primary w-full text-xs py-2"
              >
                <CalendarCheck2 className="h-3.5 w-3.5" />
                Mark Attendance
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TeacherClassesPage;
