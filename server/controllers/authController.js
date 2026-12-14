import {
  generateId,
  getStore,
  populateStudent,
  populateTeacher,
  resetStore,
  sanitizeUser,
} from '../repositories/memoryStore.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { signToken } from '../utils/jwt.js';

const formatUserResponse = (user, profile = null) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  profile,
});

const getProfileForUser = (user) => {
  const store = getStore();
  if (user.role === 'teacher') {
    const teacher = store.teachers.find((t) => t.user === user._id);
    return teacher ? populateTeacher(teacher) : null;
  }
  if (user.role === 'student') {
    const student = store.students.find((s) => s.user === user._id);
    return student ? populateStudent(student) : null;
  }
  return null;
};

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const store = getStore();
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = store.users.find((u) => u.email === normalizedEmail);

  if (!user || user.password !== String(password)) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account is deactivated. Please contact an administrator.', 403);
  }

  const profile = getProfileForUser(user);
  const token = signToken(user);

  res.status(200).json({
    success: true,
    token,
    user: formatUserResponse(sanitizeUser(user), profile),
  });
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required.', 400);
  }

  const store = getStore();
  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = store.users.find((u) => u.email === normalizedEmail);
  if (existing) {
    throw new AppError('A user with this email already exists.', 409);
  }

  const nowIso = new Date().toISOString();
  const user = {
    _id: generateId('usr'),
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
    role: role || 'student',
    isActive: true,
    tokenVersion: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.users.push(user);

  res.status(201).json({
    success: true,
    message: 'User registered successfully.',
    user: formatUserResponse(sanitizeUser(user)),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const profile = getProfileForUser(req.user);

  res.status(200).json({
    success: true,
    user: formatUserResponse(req.user, profile),
  });
});

export const logout = asyncHandler(async (req, res) => {
  const store = getStore();
  const user = store.users.find((u) => u._id === req.user._id);
  if (user) {
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.updatedAt = new Date().toISOString();
  }

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const resetDemoData = asyncHandler(async (req, res) => {
  resetStore();
  res.status(200).json({
    success: true,
    message: 'Demo data has been restored to its initial state.',
  });
});
