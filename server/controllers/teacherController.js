import {
  generateId,
  getStore,
  populateTeacher,
} from '../repositories/memoryStore.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getTeachers = asyncHandler(async (req, res) => {
  const { departmentId, search } = req.query;
  const store = getStore();

  let teachers = store.teachers
    .filter((t) => !departmentId || t.department === departmentId)
    .map(populateTeacher);

  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    teachers = teachers.filter(
      (t) =>
        t.employeeId.toLowerCase().includes(term) ||
        t.user?.name?.toLowerCase().includes(term) ||
        t.user?.email?.toLowerCase().includes(term)
    );
  }

  res.status(200).json({
    success: true,
    count: teachers.length,
    teachers,
  });
});

export const createTeacher = asyncHandler(async (req, res) => {
  const { name, email, password, employeeId, departmentId, phone, specialization } = req.body;

  if (!name || !email || !password || !employeeId || !departmentId) {
    throw new AppError('Name, email, password, employee ID, and department are required.', 400);
  }

  const store = getStore();
  const dept = store.departments.find((d) => d._id === departmentId);
  if (!dept) {
    throw new AppError('Selected department not found.', 404);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (store.users.some((u) => u.email === normalizedEmail)) {
    throw new AppError('A user with this email already exists.', 409);
  }

  const normalizedEmpId = String(employeeId).trim().toUpperCase();
  if (store.teachers.some((t) => t.employeeId === normalizedEmpId)) {
    throw new AppError('Employee ID already exists.', 409);
  }

  const nowIso = new Date().toISOString();
  const user = {
    _id: generateId('usr'),
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
    role: 'teacher',
    isActive: true,
    tokenVersion: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.users.push(user);

  const teacher = {
    _id: generateId('tch'),
    user: user._id,
    employeeId: normalizedEmpId,
    department: departmentId,
    phone: phone ? String(phone).trim() : '',
    specialization: specialization ? String(specialization).trim() : '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.teachers.push(teacher);

  res.status(201).json({
    success: true,
    message: 'Teacher created successfully.',
    teacher: populateTeacher(teacher),
  });
});

export const updateTeacher = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, employeeId, departmentId, phone, specialization, isActive } = req.body;
  const store = getStore();

  const teacher = store.teachers.find((t) => t._id === id);
  if (!teacher) {
    throw new AppError('Teacher not found.', 404);
  }

  if (departmentId) {
    const dept = store.departments.find((d) => d._id === departmentId);
    if (!dept) throw new AppError('Department not found.', 404);
    teacher.department = departmentId;
  }

  const user = store.users.find((u) => u._id === teacher.user);
  if (user) {
    if (name !== undefined) user.name = String(name).trim();
    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const dup = store.users.find((u) => u.email === normalizedEmail && u._id !== user._id);
      if (dup) throw new AppError('Email is already in use by another account.', 409);
      user.email = normalizedEmail;
    }
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    user.updatedAt = new Date().toISOString();
  }

  if (employeeId !== undefined) {
    const normalizedEmpId = String(employeeId).trim().toUpperCase();
    const dupEmp = store.teachers.find((t) => t.employeeId === normalizedEmpId && t._id !== id);
    if (dupEmp) throw new AppError('Employee ID already exists.', 409);
    teacher.employeeId = normalizedEmpId;
  }
  if (phone !== undefined) teacher.phone = String(phone).trim();
  if (specialization !== undefined) teacher.specialization = String(specialization).trim();
  teacher.updatedAt = new Date().toISOString();

  res.status(200).json({
    success: true,
    message: 'Teacher updated successfully.',
    teacher: populateTeacher(teacher),
  });
});

export const deleteTeacher = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const store = getStore();

  const idx = store.teachers.findIndex((t) => t._id === id);
  if (idx === -1) {
    throw new AppError('Teacher not found.', 404);
  }

  const teacher = store.teachers[idx];
  store.classes.forEach((cls) => {
    if (cls.teacher === teacher._id) {
      cls.teacher = null;
      cls.updatedAt = new Date().toISOString();
    }
  });

  store.teachers.splice(idx, 1);
  const userIdx = store.users.findIndex((u) => u._id === teacher.user);
  if (userIdx !== -1) store.users.splice(userIdx, 1);

  res.status(200).json({
    success: true,
    message: 'Teacher deleted successfully.',
  });
});
