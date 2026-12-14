import {
  generateId,
  getStore,
  populateClass,
} from '../repositories/memoryStore.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getClasses = asyncHandler(async (req, res) => {
  const { departmentId, teacherId } = req.query;
  const store = getStore();

  let classes = [...store.classes];

  if (req.user.role === 'teacher') {
    if (!req.teacherProfile) {
      return res.status(200).json({ success: true, count: 0, classes: [] });
    }
    classes = classes.filter((c) => c.teacher === req.teacherProfile._id);
  } else if (req.user.role === 'student') {
    if (!req.studentProfile?.classId) {
      return res.status(200).json({ success: true, count: 0, classes: [] });
    }
    classes = classes.filter((c) => c._id === req.studentProfile.classId);
  } else {
    if (departmentId) classes = classes.filter((c) => c.department === departmentId);
    if (teacherId) classes = classes.filter((c) => c.teacher === teacherId);
  }

  const populated = classes
    .map((cls) => ({
      ...populateClass(cls),
      studentCount: store.students.filter((s) => s.classId === cls._id).length,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  res.status(200).json({
    success: true,
    count: populated.length,
    classes: populated,
  });
});

export const createClass = asyncHandler(async (req, res) => {
  const { name, code, departmentId, teacherId, semester, academicYear } = req.body;

  if (!name || !code || !departmentId) {
    throw new AppError('Class name, code, and department are required.', 400);
  }

  const store = getStore();
  const dept = store.departments.find((d) => d._id === departmentId);
  if (!dept) throw new AppError('Selected department not found.', 404);

  if (teacherId) {
    const teacher = store.teachers.find((t) => t._id === teacherId);
    if (!teacher) throw new AppError('Selected teacher not found.', 404);
  }

  const normalizedCode = String(code).trim().toUpperCase();
  if (store.classes.some((c) => c.code === normalizedCode)) {
    throw new AppError('A class with this code already exists.', 409);
  }

  const nowIso = new Date().toISOString();
  const cls = {
    _id: generateId('cls'),
    name: String(name).trim(),
    code: normalizedCode,
    department: departmentId,
    teacher: teacherId || null,
    semester: Number(semester) || 1,
    academicYear: academicYear ? String(academicYear).trim() : '2026-2027',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.classes.push(cls);

  res.status(201).json({
    success: true,
    message: 'Class created successfully.',
    classItem: { ...populateClass(cls), studentCount: 0 },
  });
});

export const updateClass = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, code, departmentId, teacherId, semester, academicYear } = req.body;
  const store = getStore();

  const cls = store.classes.find((c) => c._id === id);
  if (!cls) throw new AppError('Class not found.', 404);

  if (departmentId) {
    const dept = store.departments.find((d) => d._id === departmentId);
    if (!dept) throw new AppError('Department not found.', 404);
    cls.department = departmentId;
  }

  if (teacherId !== undefined) {
    if (teacherId) {
      const teacher = store.teachers.find((t) => t._id === teacherId);
      if (!teacher) throw new AppError('Teacher not found.', 404);
      cls.teacher = teacherId;
    } else {
      cls.teacher = null;
    }
  }

  if (name !== undefined) cls.name = String(name).trim();
  if (code !== undefined) {
    const normalizedCode = String(code).trim().toUpperCase();
    const dup = store.classes.find((c) => c.code === normalizedCode && c._id !== id);
    if (dup) throw new AppError('A class with this code already exists.', 409);
    cls.code = normalizedCode;
  }
  if (semester !== undefined) cls.semester = Number(semester) || cls.semester;
  if (academicYear !== undefined) cls.academicYear = String(academicYear).trim();
  cls.updatedAt = new Date().toISOString();

  res.status(200).json({
    success: true,
    message: 'Class updated successfully.',
    classItem: {
      ...populateClass(cls),
      studentCount: store.students.filter((s) => s.classId === cls._id).length,
    },
  });
});

export const deleteClass = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const store = getStore();

  const idx = store.classes.findIndex((c) => c._id === id);
  if (idx === -1) throw new AppError('Class not found.', 404);

  store.students.forEach((s) => {
    if (s.classId === id) {
      s.classId = null;
      s.updatedAt = new Date().toISOString();
    }
  });
  store.attendance = store.attendance.filter((a) => a.classId !== id);
  store.classes.splice(idx, 1);

  res.status(200).json({
    success: true,
    message: 'Class deleted successfully.',
  });
});

export const assignStudentsToClass = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { studentIds } = req.body;
  const store = getStore();

  if (!Array.isArray(studentIds)) {
    throw new AppError('studentIds must be an array.', 400);
  }

  const cls = store.classes.find((c) => c._id === id);
  if (!cls) throw new AppError('Class not found.', 404);

  const selectedSet = new Set(studentIds.map(String));
  const nowIso = new Date().toISOString();

  store.students.forEach((s) => {
    if (selectedSet.has(s._id)) {
      s.classId = cls._id;
      s.department = cls.department;
      s.semester = cls.semester;
      s.updatedAt = nowIso;
    } else if (s.classId === cls._id) {
      s.classId = null;
      s.updatedAt = nowIso;
    }
  });

  res.status(200).json({
    success: true,
    message: `Updated student roster for ${cls.name}.`,
    assignedCount: selectedSet.size,
  });
});
