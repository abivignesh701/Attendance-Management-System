import { getLocalDateKey } from '../data/mockData';
import { storageService } from './storageService';

const VALID_STATUSES = ['Present', 'Absent', 'Late'];

class ApiError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.response = { status, data: { message } };
  }
}

let seq = 1000;
const nextId = (prefix) => `${prefix}_${Date.now().toString(36)}_${++seq}`;

const sanitizeUser = (u) => {
  if (!u) return null;
  const { password, ...rest } = u;
  return rest;
};

const normalizeDateKey = (input) => {
  if (!input) return getLocalDateKey();
  const match = String(input).trim().match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    throw new ApiError('Invalid date format. Expected YYYY-MM-DD.', 400);
  }
  return getLocalDateKey(parsed);
};

const populateTeacher = (db, teacher) => {
  if (!teacher) return null;
  const user = db.users.find((u) => u._id === teacher.user);
  const department = db.departments.find((d) => d._id === teacher.department);
  return {
    ...teacher,
    user: user ? sanitizeUser(user) : null,
    department: department ? { _id: department._id, name: department.name, code: department.code } : null,
  };
};

const populateClass = (db, cls) => {
  if (!cls) return null;
  const department = db.departments.find((d) => d._id === cls.department);
  const teacher = db.teachers.find((t) => t._id === cls.teacher);
  const teacherUser = teacher ? db.users.find((u) => u._id === teacher.user) : null;
  return {
    ...cls,
    department: department ? { _id: department._id, name: department.name, code: department.code } : null,
    teacher: teacher
      ? {
          _id: teacher._id,
          employeeId: teacher.employeeId,
          user: teacherUser ? { _id: teacherUser._id, name: teacherUser.name, email: teacherUser.email } : null,
        }
      : null,
  };
};

const populateStudent = (db, student) => {
  if (!student) return null;
  const user = db.users.find((u) => u._id === student.user);
  const department = db.departments.find((d) => d._id === student.department);
  const cls = db.classes.find((c) => c._id === student.classId);
  return {
    ...student,
    user: user ? sanitizeUser(user) : null,
    department: department ? { _id: department._id, name: department.name, code: department.code } : null,
    classId: cls ? { _id: cls._id, name: cls.name, code: cls.code, semester: cls.semester } : null,
  };
};

const populateAttendance = (db, rec) => {
  const student = db.students.find((s) => s._id === rec.student);
  const studentUser = student ? db.users.find((u) => u._id === student.user) : null;
  const cls = db.classes.find((c) => c._id === rec.classId);
  const department = db.departments.find((d) => d._id === rec.department);
  const markedBy = db.users.find((u) => u._id === rec.markedBy);
  return {
    ...rec,
    student: student
      ? {
          _id: student._id,
          rollNumber: student.rollNumber,
          user: studentUser ? { _id: studentUser._id, name: studentUser.name, email: studentUser.email } : null,
        }
      : null,
    classId: cls ? { _id: cls._id, name: cls.name, code: cls.code, semester: cls.semester } : null,
    department: department ? { _id: department._id, name: department.name, code: department.code } : null,
    markedBy: markedBy ? { _id: markedBy._id, name: markedBy.name, role: markedBy.role } : null,
  };
};

export const calculateAttendanceStats = (records = []) => {
  const total = records.length;
  let present = 0;
  let absent = 0;
  let late = 0;

  for (const r of records) {
    if (r.status === 'Present') present += 1;
    else if (r.status === 'Absent') absent += 1;
    else if (r.status === 'Late') late += 1;
  }

  // Consistent rule: Late counts as attended in percentage calculation
  const attended = present + late;
  const percentage = total > 0 ? Number(((attended / total) * 100).toFixed(1)) : 0;
  return { total, present, absent, late, attended, percentage };
};

const buildMonthlyBreakdown = (records = []) => {
  const map = new Map();
  for (const rec of records) {
    const month = rec.dateKey.slice(0, 7);
    if (!map.has(month)) map.set(month, { month, present: 0, absent: 0, late: 0, total: 0 });
    const entry = map.get(month);
    entry.total += 1;
    if (rec.status === 'Present') entry.present += 1;
    else if (rec.status === 'Absent') entry.absent += 1;
    else if (rec.status === 'Late') entry.late += 1;
  }
  return Array.from(map.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({
      ...m,
      percentage: m.total > 0 ? Number((((m.present + m.late) / m.total) * 100).toFixed(1)) : 0,
    }));
};

const buildClassBreakdown = (db, records = []) => {
  const map = new Map();
  for (const rec of records) {
    if (!map.has(rec.classId)) {
      const cls = db.classes.find((c) => c._id === rec.classId);
      map.set(rec.classId, {
        classId: rec.classId,
        className: cls?.name || 'Unknown',
        classCode: cls?.code || '-',
        total: 0,
        present: 0,
        absent: 0,
        late: 0,
      });
    }
    const entry = map.get(rec.classId);
    entry.total += 1;
    if (rec.status === 'Present') entry.present += 1;
    else if (rec.status === 'Absent') entry.absent += 1;
    else if (rec.status === 'Late') entry.late += 1;
  }
  return Array.from(map.values())
    .sort((a, b) => a.className.localeCompare(b.className))
    .map((c) => ({
      ...c,
      percentage: c.total > 0 ? Number((((c.present + c.late) / c.total) * 100).toFixed(1)) : 0,
    }));
};

const buildDepartmentBreakdown = (db, records = []) => {
  const map = new Map();
  for (const d of db.departments) {
    map.set(d._id, {
      departmentId: d._id,
      departmentName: d.name,
      departmentCode: d.code,
      total: 0,
      present: 0,
      absent: 0,
      late: 0,
    });
  }
  for (const rec of records) {
    if (!map.has(rec.department)) continue;
    const entry = map.get(rec.department);
    entry.total += 1;
    if (rec.status === 'Present') entry.present += 1;
    else if (rec.status === 'Absent') entry.absent += 1;
    else if (rec.status === 'Late') entry.late += 1;
  }
  return Array.from(map.values()).map((d) => ({
    ...d,
    percentage: d.total > 0 ? Number((((d.present + d.late) / d.total) * 100).toFixed(1)) : 0,
  }));
};

const buildStudentBreakdown = (db, records = []) => {
  const map = new Map();
  for (const rec of records) {
    if (!map.has(rec.student)) {
      const stu = db.students.find((s) => s._id === rec.student);
      const usr = stu ? db.users.find((u) => u._id === stu.user) : null;
      const cls = stu ? db.classes.find((c) => c._id === stu.classId) : null;
      const dept = stu ? db.departments.find((d) => d._id === stu.department) : null;
      map.set(rec.student, {
        studentId: rec.student,
        rollNumber: stu?.rollNumber || '-',
        name: usr?.name || 'Unknown',
        studentName: usr?.name || 'Unknown',
        className: cls?.name || '-',
        classCode: cls?.code || '-',
        departmentName: dept?.name || '-',
        total: 0,
        present: 0,
        absent: 0,
        late: 0,
      });
    }
    const entry = map.get(rec.student);
    entry.total += 1;
    if (rec.status === 'Present') entry.present += 1;
    else if (rec.status === 'Absent') entry.absent += 1;
    else if (rec.status === 'Late') entry.late += 1;
  }
  return Array.from(map.values())
    .sort((a, b) => a.rollNumber.localeCompare(b.rollNumber))
    .map((s) => ({
      ...s,
      percentage: s.total > 0 ? Number((((s.present + s.late) / s.total) * 100).toFixed(1)) : 0,
    }));
};

const formatCsv = (records = []) => {
  const escape = (v) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const headers = ['Date', 'Roll Number', 'Student Name', 'Department', 'Class', 'Status', 'Remarks', 'Marked By', 'Updated At'];
  const lines = [headers.join(',')];
  for (const r of records) {
    lines.push(
      [
        r.dateKey || '',
        r.student?.rollNumber || '',
        r.student?.user?.name || '',
        r.department?.name || '',
        r.classId ? `${r.classId.name} (${r.classId.code})` : '',
        r.status || '',
        r.remarks || '',
        r.markedBy?.name || '',
        r.updatedAt || '',
      ]
        .map(escape)
        .join(',')
    );
  }
  return lines.join('\n');
};

const getCurrentAuth = (db) => {
  const token = storageService.getToken();
  const sessionUser = storageService.getSessionUser();
  if (!token || !sessionUser) {
    throw new ApiError('Not authorized. Please log in to continue.', 401);
  }
  const user = db.users.find((u) => u._id === sessionUser.id);
  if (!user) throw new ApiError('User account no longer exists.', 401);
  if (!user.isActive) throw new ApiError('Your account has been deactivated.', 403);

  const teacherProfile = user.role === 'teacher' ? db.teachers.find((t) => t.user === user._id) : null;
  const studentProfile = user.role === 'student' ? db.students.find((s) => s.user === user._id) : null;
  return { user, teacherProfile, studentProfile };
};

const requireRoles = (user, ...roles) => {
  if (!roles.includes(user.role)) {
    throw new ApiError('Forbidden: you do not have permission to access this resource.', 403);
  }
};

const filterAttendanceRecords = (db, auth, params = {}) => {
  const { date, startDate, endDate, departmentId, classId, studentId, status } = params;
  let records = [...db.attendance];

  if (auth.user.role === 'teacher') {
    if (!auth.teacherProfile) return [];
    const allowedClassIds = db.classes
      .filter((c) => c.teacher === auth.teacherProfile._id)
      .map((c) => c._id);
    if (classId) {
      if (!allowedClassIds.includes(classId)) throw new ApiError('You are not assigned to this class.', 403);
      records = records.filter((r) => r.classId === classId);
    } else {
      records = records.filter((r) => allowedClassIds.includes(r.classId));
    }
    if (studentId) records = records.filter((r) => r.student === studentId);
  } else if (auth.user.role === 'student') {
    if (!auth.studentProfile) throw new ApiError('Student profile not found.', 404);
    records = records.filter((r) => r.student === auth.studentProfile._id);
  } else {
    if (departmentId) records = records.filter((r) => r.department === departmentId);
    if (classId) records = records.filter((r) => r.classId === classId);
    if (studentId) records = records.filter((r) => r.student === studentId);
  }

  if (status && VALID_STATUSES.includes(status)) {
    records = records.filter((r) => r.status === status);
  }
  if (date) {
    const dk = normalizeDateKey(date);
    records = records.filter((r) => r.dateKey === dk);
  } else {
    if (startDate) {
      const sk = normalizeDateKey(startDate);
      records = records.filter((r) => r.dateKey >= sk);
    }
    if (endDate) {
      const ek = normalizeDateKey(endDate);
      records = records.filter((r) => r.dateKey <= ek);
    }
  }

  return records.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
};

export const handleLocalRequest = async (method, url, body = {}, config = {}) => {
  const [path, queryStr] = url.split('?');
  const params = { ...(config.params || {}) };
  if (queryStr) {
    new URLSearchParams(queryStr).forEach((val, key) => {
      params[key] = val;
    });
  }

  const db = storageService.getDataset();

  // AUTH
  if (method === 'POST' && path === '/auth/login') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = db.users.find((u) => u.email === email);
    if (!user || user.password !== password) {
      throw new ApiError('Invalid email or password.', 401);
    }
    if (!user.isActive) {
      throw new ApiError('Your account is deactivated. Please contact an administrator.', 403);
    }
    const profile =
      user.role === 'teacher'
        ? populateTeacher(db, db.teachers.find((t) => t.user === user._id))
        : user.role === 'student'
          ? populateStudent(db, db.students.find((s) => s.user === user._id))
          : null;

    const formatted = { id: user._id, name: user.name, email: user.email, role: user.role, isActive: user.isActive, profile };
    return { data: { success: true, token: `demo_token_${user._id}_${Date.now()}`, user: formatted } };
  }

  if (method === 'POST' && path === '/auth/logout') {
    return { data: { success: true, message: 'Logged out successfully.' } };
  }

  if (method === 'POST' && path === '/auth/reset-demo') {
    storageService.resetDataset();
    return { data: { success: true, message: 'Demo data restored to initial state.' } };
  }

  const auth = getCurrentAuth(db);

  if (method === 'GET' && path === '/auth/me') {
    const profile =
      auth.user.role === 'teacher'
        ? populateTeacher(db, auth.teacherProfile)
        : auth.user.role === 'student'
          ? populateStudent(db, auth.studentProfile)
          : null;
    return {
      data: {
        success: true,
        user: {
          id: auth.user._id,
          name: auth.user.name,
          email: auth.user.email,
          role: auth.user.role,
          isActive: auth.user.isActive,
          profile,
        },
      },
    };
  }

  // DASHBOARDS
  if (method === 'GET' && path === '/dashboard/admin') {
    requireRoles(auth.user, 'admin');
    const todayKey = getLocalDateKey();
    const todayRecs = db.attendance.filter((a) => a.dateKey === todayKey);
    const overall = calculateAttendanceStats(db.attendance);
    const today = calculateAttendanceStats(todayRecs);
    return {
      data: {
        success: true,
        stats: {
          totalStudents: db.students.length,
          totalTeachers: db.teachers.length,
          totalClasses: db.classes.length,
          totalDepartments: db.departments.length,
          overallPercentage: overall.percentage,
          totalRecords: overall.total,
          presentCount: overall.present,
          absentCount: overall.absent,
          lateCount: overall.late,
          today: { date: todayKey, ...today },
        },
        monthlyTrends: buildMonthlyBreakdown(db.attendance),
        classComparison: buildClassBreakdown(db, db.attendance),
        departmentComparison: buildDepartmentBreakdown(db, db.attendance),
      },
    };
  }

  if (method === 'GET' && path === '/dashboard/teacher') {
    requireRoles(auth.user, 'teacher');
    if (!auth.teacherProfile) throw new ApiError('Teacher profile not found.', 404);
    const todayKey = getLocalDateKey();
    const classes = db.classes
      .filter((c) => c.teacher === auth.teacherProfile._id)
      .map((c) => populateClass(db, c))
      .sort((a, b) => a.name.localeCompare(b.name));
    const classIds = new Set(classes.map((c) => c._id));
    const totalStudents = db.students.filter((s) => classIds.has(s.classId)).length;
    const allAtt = db.attendance.filter((a) => classIds.has(a.classId));
    const todayAtt = allAtt.filter((a) => a.dateKey === todayKey);
    const overall = calculateAttendanceStats(allAtt);
    const today = calculateAttendanceStats(todayAtt);

    return {
      data: {
        success: true,
        stats: {
          assignedClasses: classes.length,
          totalStudents,
          overallPercentage: overall.percentage,
          presentCount: overall.present,
          absentCount: overall.absent,
          lateCount: overall.late,
          today: { date: todayKey, ...today },
        },
        classes,
        classBreakdown: buildClassBreakdown(db, allAtt),
        monthlyTrends: buildMonthlyBreakdown(allAtt),
      },
    };
  }

  if (method === 'GET' && path === '/dashboard/student') {
    requireRoles(auth.user, 'student');
    if (!auth.studentProfile) throw new ApiError('Student profile not found.', 404);
    const student = populateStudent(db, auth.studentProfile);
    const rawRecs = db.attendance
      .filter((a) => a.student === student._id)
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    return {
      data: {
        success: true,
        student,
        stats: calculateAttendanceStats(rawRecs),
        monthlySummary: buildMonthlyBreakdown(rawRecs),
        recentAttendance: rawRecs.slice(0, 12).map((r) => populateAttendance(db, r)),
      },
    };
  }

  // DEPARTMENTS
  if (path === '/departments' && method === 'GET') {
    const departments = [...db.departments].sort((a, b) => a.name.localeCompare(b.name));
    return { data: { success: true, count: departments.length, departments } };
  }
  if (path === '/departments' && method === 'POST') {
    requireRoles(auth.user, 'admin');
    const name = String(body.name || '').trim();
    const code = String(body.code || '').trim().toUpperCase();
    if (!name || !code) throw new ApiError('Department name and code are required.', 400);
    if (db.departments.some((d) => d.code === code || d.name.toLowerCase() === name.toLowerCase())) {
      throw new ApiError('A department with this name or code already exists.', 409);
    }
    const nowIso = new Date().toISOString();
    const department = {
      _id: nextId('dept'),
      name,
      code,
      headOfDepartment: String(body.headOfDepartment || '').trim(),
      description: String(body.description || '').trim(),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.departments.push(department);
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Department created successfully.', department } };
  }
  if (path.startsWith('/departments/') && method === 'PUT') {
    requireRoles(auth.user, 'admin');
    const id = path.split('/')[2];
    const dept = db.departments.find((d) => d._id === id);
    if (!dept) throw new ApiError('Department not found.', 404);
    if (body.name !== undefined) dept.name = String(body.name).trim();
    if (body.code !== undefined) dept.code = String(body.code).trim().toUpperCase();
    if (body.headOfDepartment !== undefined) dept.headOfDepartment = String(body.headOfDepartment).trim();
    if (body.description !== undefined) dept.description = String(body.description).trim();
    dept.updatedAt = new Date().toISOString();
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Department updated successfully.', department: dept } };
  }
  if (path.startsWith('/departments/') && method === 'DELETE') {
    requireRoles(auth.user, 'admin');
    const id = path.split('/')[2];
    if (db.students.some((s) => s.department === id) || db.teachers.some((t) => t.department === id) || db.classes.some((c) => c.department === id)) {
      throw new ApiError('Cannot delete department while teachers, classes, or students are assigned to it.', 400);
    }
    db.departments = db.departments.filter((d) => d._id !== id);
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Department deleted successfully.' } };
  }

  // TEACHERS
  if (path === '/teachers' && method === 'GET') {
    requireRoles(auth.user, 'admin', 'teacher');
    let list = db.teachers
      .filter((t) => !params.departmentId || t.department === params.departmentId)
      .map((t) => populateTeacher(db, t));
    if (params.search?.trim()) {
      const term = params.search.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.employeeId.toLowerCase().includes(term) ||
          t.user?.name?.toLowerCase().includes(term) ||
          t.user?.email?.toLowerCase().includes(term)
      );
    }
    return { data: { success: true, count: list.length, teachers: list } };
  }
  if (path === '/teachers' && method === 'POST') {
    requireRoles(auth.user, 'admin');
    const { name, email, password, employeeId, departmentId, phone, specialization } = body;
    if (!name || !email || !password || !employeeId || !departmentId) {
      throw new ApiError('Name, email, password, employee ID, and department are required.', 400);
    }
    const normEmail = String(email).trim().toLowerCase();
    const normEmp = String(employeeId).trim().toUpperCase();
    if (db.users.some((u) => u.email === normEmail)) throw new ApiError('Email already exists.', 409);
    if (db.teachers.some((t) => t.employeeId === normEmp)) throw new ApiError('Employee ID already exists.', 409);
    const nowIso = new Date().toISOString();
    const user = { _id: nextId('usr'), name: String(name).trim(), email: normEmail, password: String(password), role: 'teacher', isActive: true, createdAt: nowIso, updatedAt: nowIso };
    db.users.push(user);
    const teacher = { _id: nextId('tch'), user: user._id, employeeId: normEmp, department: departmentId, phone: String(phone || '').trim(), specialization: String(specialization || '').trim(), createdAt: nowIso, updatedAt: nowIso };
    db.teachers.push(teacher);
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Teacher created successfully.', teacher: populateTeacher(db, teacher) } };
  }
  if (path.startsWith('/teachers/') && method === 'PUT') {
    requireRoles(auth.user, 'admin');
    const id = path.split('/')[2];
    const teacher = db.teachers.find((t) => t._id === id);
    if (!teacher) throw new ApiError('Teacher not found.', 404);
    const user = db.users.find((u) => u._id === teacher.user);
    if (user) {
      if (body.name !== undefined) user.name = String(body.name).trim();
      if (body.email !== undefined) user.email = String(body.email).trim().toLowerCase();
      if (body.isActive !== undefined) user.isActive = Boolean(body.isActive);
      user.updatedAt = new Date().toISOString();
    }
    if (body.employeeId !== undefined) teacher.employeeId = String(body.employeeId).trim().toUpperCase();
    if (body.departmentId) teacher.department = body.departmentId;
    if (body.phone !== undefined) teacher.phone = String(body.phone).trim();
    if (body.specialization !== undefined) teacher.specialization = String(body.specialization).trim();
    teacher.updatedAt = new Date().toISOString();
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Teacher updated successfully.', teacher: populateTeacher(db, teacher) } };
  }
  if (path.startsWith('/teachers/') && method === 'DELETE') {
    requireRoles(auth.user, 'admin');
    const id = path.split('/')[2];
    const teacher = db.teachers.find((t) => t._id === id);
    if (!teacher) throw new ApiError('Teacher not found.', 404);
    db.classes.forEach((c) => {
      if (c.teacher === id) c.teacher = null;
    });
    db.teachers = db.teachers.filter((t) => t._id !== id);
    db.users = db.users.filter((u) => u._id !== teacher.user);
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Teacher deleted successfully.' } };
  }

  // CLASSES
  if (path === '/classes' && method === 'GET') {
    let list = [...db.classes];
    if (auth.user.role === 'teacher') {
      list = auth.teacherProfile ? list.filter((c) => c.teacher === auth.teacherProfile._id) : [];
    } else if (auth.user.role === 'student') {
      list = auth.studentProfile?.classId ? list.filter((c) => c._id === auth.studentProfile.classId) : [];
    } else {
      if (params.departmentId) list = list.filter((c) => c.department === params.departmentId);
      if (params.teacherId) list = list.filter((c) => c.teacher === params.teacherId);
    }
    const classes = list
      .map((c) => ({
        ...populateClass(db, c),
        studentCount: db.students.filter((s) => s.classId === c._id).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return { data: { success: true, count: classes.length, classes } };
  }
  if (path === '/classes' && method === 'POST') {
    requireRoles(auth.user, 'admin');
    const { name, code, departmentId, teacherId, semester, academicYear } = body;
    if (!name || !code || !departmentId) throw new ApiError('Class name, code, and department are required.', 400);
    const normCode = String(code).trim().toUpperCase();
    if (db.classes.some((c) => c.code === normCode)) throw new ApiError('Class code already exists.', 409);
    const nowIso = new Date().toISOString();
    const cls = {
      _id: nextId('cls'),
      name: String(name).trim(),
      code: normCode,
      department: departmentId,
      teacher: teacherId || null,
      semester: Number(semester) || 1,
      academicYear: String(academicYear || '2026-2027').trim(),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    db.classes.push(cls);
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Class created successfully.', classItem: { ...populateClass(db, cls), studentCount: 0 } } };
  }
  if (path.match(/^\/classes\/[^/]+\/assign-students$/) && method === 'PUT') {
    requireRoles(auth.user, 'admin');
    const id = path.split('/')[2];
    const cls = db.classes.find((c) => c._id === id);
    if (!cls) throw new ApiError('Class not found.', 404);
    const selected = new Set((body.studentIds || []).map(String));
    db.students.forEach((s) => {
      if (selected.has(s._id)) {
        s.classId = cls._id;
        s.department = cls.department;
        s.semester = cls.semester;
      } else if (s.classId === cls._id) {
        s.classId = null;
      }
    });
    storageService.saveDataset(db);
    return { data: { success: true, message: `Updated student roster for ${cls.name}.`, assignedCount: selected.size } };
  }
  if (path.startsWith('/classes/') && method === 'PUT') {
    requireRoles(auth.user, 'admin');
    const id = path.split('/')[2];
    const cls = db.classes.find((c) => c._id === id);
    if (!cls) throw new ApiError('Class not found.', 404);
    if (body.name !== undefined) cls.name = String(body.name).trim();
    if (body.code !== undefined) cls.code = String(body.code).trim().toUpperCase();
    if (body.departmentId) cls.department = body.departmentId;
    if (body.teacherId !== undefined) cls.teacher = body.teacherId || null;
    if (body.semester !== undefined) cls.semester = Number(body.semester) || cls.semester;
    if (body.academicYear !== undefined) cls.academicYear = String(body.academicYear).trim();
    cls.updatedAt = new Date().toISOString();
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Class updated successfully.', classItem: populateClass(db, cls) } };
  }
  if (path.startsWith('/classes/') && method === 'DELETE') {
    requireRoles(auth.user, 'admin');
    const id = path.split('/')[2];
    db.students.forEach((s) => {
      if (s.classId === id) s.classId = null;
    });
    db.attendance = db.attendance.filter((a) => a.classId !== id);
    db.classes = db.classes.filter((c) => c._id !== id);
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Class deleted successfully.' } };
  }

  // STUDENTS
  if (path === '/students' && method === 'GET') {
    let list = [...db.students];
    if (auth.user.role === 'teacher') {
      const allowed = db.classes.filter((c) => c.teacher === auth.teacherProfile?._id).map((c) => c._id);
      if (params.classId) {
        if (!allowed.includes(params.classId)) throw new ApiError('You are not assigned to this class.', 403);
        list = list.filter((s) => s.classId === params.classId);
      } else {
        list = list.filter((s) => allowed.includes(s.classId));
      }
    } else if (auth.user.role === 'student') {
      list = auth.studentProfile ? list.filter((s) => s._id === auth.studentProfile._id) : [];
    } else {
      if (params.departmentId) list = list.filter((s) => s.department === params.departmentId);
      if (params.classId) list = list.filter((s) => s.classId === params.classId);
    }

    let students = list.map((s) => populateStudent(db, s)).sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));
    if (params.search?.trim()) {
      const term = params.search.trim().toLowerCase();
      students = students.filter(
        (s) =>
          s.rollNumber.toLowerCase().includes(term) ||
          s.user?.name?.toLowerCase().includes(term) ||
          s.user?.email?.toLowerCase().includes(term)
      );
    }
    const total = students.length;
    const pageNum = Math.max(1, Number(params.page) || 1);
    const limitNum = Math.max(1, Math.min(200, Number(params.limit) || 100));
    const paginated = students.slice((pageNum - 1) * limitNum, pageNum * limitNum);
    return {
      data: {
        success: true,
        count: paginated.length,
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum) || 1,
        students: paginated,
      },
    };
  }
  if (path === '/students' && method === 'POST') {
    requireRoles(auth.user, 'admin');
    const { name, email, password, rollNumber, departmentId, classId, semester, phone } = body;
    if (!name || !email || !password || !rollNumber || !departmentId) {
      throw new ApiError('Name, email, password, roll number, and department are required.', 400);
    }
    const normEmail = String(email).trim().toLowerCase();
    const normRoll = String(rollNumber).trim().toUpperCase();
    if (db.users.some((u) => u.email === normEmail)) throw new ApiError('Email already exists.', 409);
    if (db.students.some((s) => s.rollNumber === normRoll)) throw new ApiError('Roll number already exists.', 409);
    const nowIso = new Date().toISOString();
    const user = { _id: nextId('usr'), name: String(name).trim(), email: normEmail, password: String(password), role: 'student', isActive: true, createdAt: nowIso, updatedAt: nowIso };
    db.users.push(user);
    const student = { _id: nextId('stu'), user: user._id, rollNumber: normRoll, department: departmentId, classId: classId || null, semester: Number(semester) || 1, phone: String(phone || '').trim(), createdAt: nowIso, updatedAt: nowIso };
    db.students.push(student);
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Student created successfully.', student: populateStudent(db, student) } };
  }
  if (path.startsWith('/students/') && method === 'PUT') {
    requireRoles(auth.user, 'admin');
    const id = path.split('/')[2];
    const student = db.students.find((s) => s._id === id);
    if (!student) throw new ApiError('Student not found.', 404);
    const user = db.users.find((u) => u._id === student.user);
    if (user) {
      if (body.name !== undefined) user.name = String(body.name).trim();
      if (body.email !== undefined) user.email = String(body.email).trim().toLowerCase();
      if (body.isActive !== undefined) user.isActive = Boolean(body.isActive);
      user.updatedAt = new Date().toISOString();
    }
    if (body.rollNumber !== undefined) student.rollNumber = String(body.rollNumber).trim().toUpperCase();
    if (body.departmentId) student.department = body.departmentId;
    if (body.classId !== undefined) student.classId = body.classId || null;
    if (body.semester !== undefined) student.semester = Number(body.semester) || student.semester;
    if (body.phone !== undefined) student.phone = String(body.phone).trim();
    student.updatedAt = new Date().toISOString();
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Student updated successfully.', student: populateStudent(db, student) } };
  }
  if (path.startsWith('/students/') && method === 'DELETE') {
    requireRoles(auth.user, 'admin');
    const id = path.split('/')[2];
    const student = db.students.find((s) => s._id === id);
    if (!student) throw new ApiError('Student not found.', 404);
    db.attendance = db.attendance.filter((a) => a.student !== id);
    db.students = db.students.filter((s) => s._id !== id);
    db.users = db.users.filter((u) => u._id !== student.user);
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Student deleted successfully.' } };
  }

  // ATTENDANCE
  if (path === '/attendance' && method === 'GET') {
    const raw = filterAttendanceRecords(db, auth, params);
    const stats = calculateAttendanceStats(raw);
    const total = raw.length;
    const pageNum = Math.max(1, Number(params.page) || 1);
    const limitNum = Math.max(1, Math.min(500, Number(params.limit) || 100));
    const records = raw.slice((pageNum - 1) * limitNum, pageNum * limitNum).map((r) => populateAttendance(db, r));
    return { data: { success: true, count: records.length, total, page: pageNum, pages: Math.ceil(total / limitNum) || 1, stats, records } };
  }
  if (path === '/attendance' && method === 'POST') {
    requireRoles(auth.user, 'admin', 'teacher');
    const { classId, date, records, studentId, status, remarks } = body;
    const cls = db.classes.find((c) => c._id === classId);
    if (!cls) throw new ApiError('Class not found.', 404);
    if (auth.user.role === 'teacher' && cls.teacher !== auth.teacherProfile?._id) {
      throw new ApiError('Forbidden: you are not assigned to this class.', 403);
    }
    const dateKey = normalizeDateKey(date);
    const entries = Array.isArray(records) ? records : studentId ? [{ studentId, status, remarks }] : [];
    if (entries.length === 0) throw new ApiError('At least one attendance record is required.', 400);

    for (const item of entries) {
      if (!VALID_STATUSES.includes(item.status)) throw new ApiError(`Invalid status "${item.status}".`, 400);
      const dup = db.attendance.find((a) => a.student === item.studentId && a.classId === cls._id && a.dateKey === dateKey);
      if (dup) {
        const stu = db.students.find((s) => s._id === item.studentId);
        throw new ApiError(`Attendance already exists for ${dateKey} (${stu?.rollNumber || item.studentId}).`, 409);
      }
    }

    const nowIso = new Date().toISOString();
    const created = entries.map((item) => {
      const doc = {
        _id: nextId('att'),
        student: item.studentId,
        classId: cls._id,
        department: cls.department,
        markedBy: auth.user._id,
        date: `${dateKey}T00:00:00.000Z`,
        dateKey,
        status: item.status,
        remarks: String(item.remarks || '').trim(),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      db.attendance.push(doc);
      return doc;
    });
    storageService.saveDataset(db);
    return { data: { success: true, message: `Attendance marked for ${created.length} student(s) on ${dateKey}.`, count: created.length, records: created.map((r) => populateAttendance(db, r)) } };
  }
  if (path === '/attendance/reports' && method === 'GET') {
    const raw = filterAttendanceRecords(db, auth, params);
    const populated = raw.map((r) => populateAttendance(db, r));
    if (params.format === 'csv') {
      return { data: formatCsv(populated) };
    }
    return {
      data: {
        success: true,
        stats: calculateAttendanceStats(raw),
        monthlyBreakdown: buildMonthlyBreakdown(raw),
        classBreakdown: buildClassBreakdown(db, raw),
        departmentBreakdown: buildDepartmentBreakdown(db, raw),
        studentBreakdown: buildStudentBreakdown(db, raw),
        records: populated,
      },
    };
  }
  if (path.startsWith('/attendance/student/') && method === 'GET') {
    const sid = path.split('/')[3];
    if (auth.user.role === 'student' && auth.studentProfile?._id !== sid) {
      throw new ApiError('Forbidden: you can only view your own attendance history.', 403);
    }
    const raw = db.attendance.filter((a) => a.student === sid).sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    return {
      data: {
        success: true,
        stats: calculateAttendanceStats(raw),
        monthlySummary: buildMonthlyBreakdown(raw),
        records: raw.map((r) => populateAttendance(db, r)),
      },
    };
  }
  if (path.startsWith('/attendance/') && method === 'PUT') {
    requireRoles(auth.user, 'admin', 'teacher');
    const id = path.split('/')[2];
    const rec = db.attendance.find((a) => a._id === id);
    if (!rec) throw new ApiError('Attendance record not found.', 404);
    if (auth.user.role === 'teacher') {
      const cls = db.classes.find((c) => c._id === rec.classId);
      if (!cls || cls.teacher !== auth.teacherProfile?._id) {
        throw new ApiError('Forbidden: you are not assigned to this class.', 403);
      }
    }
    if (body.status !== undefined) {
      if (!VALID_STATUSES.includes(body.status)) throw new ApiError('Invalid status.', 400);
      rec.status = body.status;
    }
    if (body.remarks !== undefined) rec.remarks = String(body.remarks).trim();
    rec.markedBy = auth.user._id;
    rec.updatedAt = new Date().toISOString();
    storageService.saveDataset(db);
    return { data: { success: true, message: 'Attendance updated successfully.', record: populateAttendance(db, rec) } };
  }

  // USERS
  if (path === '/users' && method === 'GET') {
    requireRoles(auth.user, 'admin');
    let users = db.users
      .filter((u) => !params.role || u.role === params.role)
      .map(sanitizeUser);
    if (params.search?.trim()) {
      const term = params.search.trim().toLowerCase();
      users = users.filter((u) => u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term));
    }
    return { data: { success: true, count: users.length, users } };
  }
  if (path.startsWith('/users/') && method === 'PUT') {
    requireRoles(auth.user, 'admin');
    const id = path.split('/')[2];
    const user = db.users.find((u) => u._id === id);
    if (!user) throw new ApiError('User not found.', 404);
    if (body.name !== undefined) user.name = String(body.name).trim();
    if (body.isActive !== undefined) user.isActive = Boolean(body.isActive);
    if (body.role !== undefined) user.role = body.role;
    user.updatedAt = new Date().toISOString();
    storageService.saveDataset(db);
    return { data: { success: true, message: 'User updated successfully.', user: sanitizeUser(user) } };
  }
  if (path.startsWith('/users/') && method === 'DELETE') {
    requireRoles(auth.user, 'admin');
    const id = path.split('/')[2];
    if (auth.user._id === id) throw new ApiError('You cannot delete your own administrator account.', 400);
    const student = db.students.find((s) => s.user === id);
    if (student) {
      db.attendance = db.attendance.filter((a) => a.student !== student._id);
      db.students = db.students.filter((s) => s._id !== student._id);
    }
    const teacher = db.teachers.find((t) => t.user === id);
    if (teacher) {
      db.classes.forEach((c) => {
        if (c.teacher === teacher._id) c.teacher = null;
      });
      db.teachers = db.teachers.filter((t) => t._id !== teacher._id);
    }
    db.users = db.users.filter((u) => u._id !== id);
    storageService.saveDataset(db);
    return { data: { success: true, message: 'User deleted successfully.' } };
  }

  throw new ApiError(`Unsupported endpoint: ${method} ${path}`, 404);
};
