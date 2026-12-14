import { getStore, sanitizeUser } from '../repositories/memoryStore.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const store = getStore();

  let users = store.users
    .filter((u) => !role || u.role === role)
    .map(sanitizeUser)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    users = users.filter(
      (u) => u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term)
    );
  }

  res.status(200).json({
    success: true,
    count: users.length,
    users,
  });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, isActive, role } = req.body;
  const store = getStore();

  const user = store.users.find((u) => u._id === id);
  if (!user) throw new AppError('User not found.', 404);

  if (name !== undefined) user.name = String(name).trim();
  if (isActive !== undefined) user.isActive = Boolean(isActive);
  if (role !== undefined && ['admin', 'teacher', 'student'].includes(role)) {
    user.role = role;
  }
  user.updatedAt = new Date().toISOString();

  res.status(200).json({
    success: true,
    message: 'User updated successfully.',
    user: sanitizeUser(user),
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const store = getStore();

  if (req.user._id === id) {
    throw new AppError('You cannot delete your own administrator account.', 400);
  }

  const idx = store.users.findIndex((u) => u._id === id);
  if (idx === -1) throw new AppError('User not found.', 404);

  const user = store.users[idx];
  const student = store.students.find((s) => s.user === user._id);
  if (student) {
    store.attendance = store.attendance.filter((a) => a.student !== student._id);
    store.students = store.students.filter((s) => s._id !== student._id);
  }

  const teacher = store.teachers.find((t) => t.user === user._id);
  if (teacher) {
    store.classes.forEach((c) => {
      if (c.teacher === teacher._id) c.teacher = null;
    });
    store.teachers = store.teachers.filter((t) => t._id !== teacher._id);
  }

  store.users.splice(idx, 1);

  res.status(200).json({
    success: true,
    message: 'User deleted successfully.',
  });
});
