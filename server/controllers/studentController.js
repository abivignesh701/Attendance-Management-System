import {
  generateId,
  getStore,
  populateStudent,
} from '../repositories/memoryStore.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getStudents = asyncHandler(async (req, res) => {
  const { departmentId, classId, search, page = 1, limit = 100 } = req.query;
  const store = getStore();

  let filtered = [...store.students];

  if (req.user.role === 'teacher') {
    if (!req.teacherProfile) {
      return res.status(200).json({ success: true, count: 0, total: 0, students: [] });
    }
    const allowedClassIds = store.classes
      .filter((c) => c.teacher === req.teacherProfile._id)
      .map((c) => c._id);

    if (classId) {
      if (!allowedClassIds.includes(String(classId))) {
        throw new AppError('You are not assigned to this class.', 403);
      }
      filtered = filtered.filter((s) => s.classId === classId);
    } else {
      filtered = filtered.filter((s) => allowedClassIds.includes(s.classId));
    }
  } else if (req.user.role === 'student') {
    if (!req.studentProfile) {
      throw new AppError('Student profile not found.', 404);
    }
    filtered = filtered.filter((s) => s._id === req.studentProfile._id);
  } else {
    if (departmentId) filtered = filtered.filter((s) => s.department === departmentId);
    if (classId) filtered = filtered.filter((s) => s.classId === classId);
  }

  let students = filtered
    .map(populateStudent)
    .sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));

  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    students = students.filter(
      (s) =>
        s.rollNumber.toLowerCase().includes(term) ||
        s.user?.name?.toLowerCase().includes(term) ||
        s.user?.email?.toLowerCase().includes(term)
    );
  }

  const total = students.length;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.max(1, Math.min(200, Number(limit) || 100));
  const paginated = students.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  res.status(200).json({
    success: true,
    count: paginated.length,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum) || 1,
    students: paginated,
  });
});

export const getStudentById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const store = getStore();

  if (req.user.role === 'student' && req.studentProfile?._id !== id) {
    throw new AppError('You can only view your own student profile.', 403);
  }

  const raw = store.students.find((s) => s._id === id);
  if (!raw) throw new AppError('Student not found.', 404);

  if (req.user.role === 'teacher') {
    const assigned = store.classes.some(
      (c) => c._id === raw.classId && c.teacher === req.teacherProfile?._id
    );
    if (!assigned) {
      throw new AppError('You are not authorized to view this student.', 403);
    }
  }

  res.status(200).json({
    success: true,
    student: populateStudent(raw),
  });
});

export const createStudent = asyncHandler(async (req, res) => {
  const { name, email, password, rollNumber, departmentId, classId, semester, phone } = req.body;

  if (!name || !email || !password || !rollNumber || !departmentId) {
    throw new AppError('Name, email, password, roll number, and department are required.', 400);
  }

  const store = getStore();
  const dept = store.departments.find((d) => d._id === departmentId);
  if (!dept) throw new AppError('Selected department not found.', 404);

  if (classId) {
    const cls = store.classes.find((c) => c._id === classId);
    if (!cls) throw new AppError('Selected class not found.', 404);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (store.users.some((u) => u.email === normalizedEmail)) {
    throw new AppError('A user with this email already exists.', 409);
  }

  const normalizedRoll = String(rollNumber).trim().toUpperCase();
  if (store.students.some((s) => s.rollNumber === normalizedRoll)) {
    throw new AppError('A student with this roll number already exists.', 409);
  }

  const nowIso = new Date().toISOString();
  const user = {
    _id: generateId('usr'),
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
    role: 'student',
    isActive: true,
    tokenVersion: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.users.push(user);

  const student = {
    _id: generateId('stu'),
    user: user._id,
    rollNumber: normalizedRoll,
    department: departmentId,
    classId: classId || null,
    semester: Number(semester) || 1,
    phone: phone ? String(phone).trim() : '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.students.push(student);

  res.status(201).json({
    success: true,
    message: 'Student created successfully.',
    student: populateStudent(student),
  });
});

export const updateStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, rollNumber, departmentId, classId, semester, phone, isActive } = req.body;
  const store = getStore();

  const student = store.students.find((s) => s._id === id);
  if (!student) throw new AppError('Student not found.', 404);

  if (departmentId) {
    const dept = store.departments.find((d) => d._id === departmentId);
    if (!dept) throw new AppError('Department not found.', 404);
    student.department = departmentId;
  }

  if (classId !== undefined) {
    if (classId) {
      const cls = store.classes.find((c) => c._id === classId);
      if (!cls) throw new AppError('Class not found.', 404);
      student.classId = classId;
    } else {
      student.classId = null;
    }
  }

  const user = store.users.find((u) => u._id === student.user);
  if (user) {
    if (name !== undefined) user.name = String(name).trim();
    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const dup = store.users.find((u) => u.email === normalizedEmail && u._id !== user._id);
      if (dup) throw new AppError('Email is already in use.', 409);
      user.email = normalizedEmail;
    }
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    user.updatedAt = new Date().toISOString();
  }

  if (rollNumber !== undefined) {
    const normalizedRoll = String(rollNumber).trim().toUpperCase();
    const dupRoll = store.students.find((s) => s.rollNumber === normalizedRoll && s._id !== id);
    if (dupRoll) throw new AppError('Roll number already exists.', 409);
    student.rollNumber = normalizedRoll;
  }
  if (semester !== undefined) student.semester = Number(semester) || student.semester;
  if (phone !== undefined) student.phone = String(phone).trim();
  student.updatedAt = new Date().toISOString();

  res.status(200).json({
    success: true,
    message: 'Student updated successfully.',
    student: populateStudent(student),
  });
});

export const deleteStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const store = getStore();

  const idx = store.students.findIndex((s) => s._id === id);
  if (idx === -1) throw new AppError('Student not found.', 404);

  const student = store.students[idx];
  store.attendance = store.attendance.filter((a) => a.student !== student._id);
  store.students.splice(idx, 1);

  const userIdx = store.users.findIndex((u) => u._id === student.user);
  if (userIdx !== -1) store.users.splice(userIdx, 1);

  res.status(200).json({
    success: true,
    message: 'Student deleted successfully.',
  });
});

export const assignClassToStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { classId } = req.body;
  const store = getStore();

  const student = store.students.find((s) => s._id === id);
  if (!student) throw new AppError('Student not found.', 404);

  if (classId) {
    const cls = store.classes.find((c) => c._id === classId);
    if (!cls) throw new AppError('Class not found.', 404);
    student.classId = cls._id;
    student.department = cls.department;
    student.semester = cls.semester;
  } else {
    student.classId = null;
  }

  student.updatedAt = new Date().toISOString();

  res.status(200).json({
    success: true,
    message: 'Student class assignment updated.',
    student: populateStudent(student),
  });
});
