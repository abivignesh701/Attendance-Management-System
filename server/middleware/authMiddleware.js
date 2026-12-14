import { getStore, sanitizeUser } from '../repositories/memoryStore.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyToken } from '../utils/jwt.js';

export const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Not authorized. Please log in to continue.', 401);
  }

  const token = authHeader.split(' ')[1];
  let decoded;
  try {
    decoded = verifyToken(token);
  } catch {
    throw new AppError('Session expired or invalid token. Please log in again.', 401);
  }

  const store = getStore();
  const user = store.users.find((u) => u._id === decoded.id);
  if (!user) {
    throw new AppError('User account no longer exists.', 401);
  }
  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }
  if ((user.tokenVersion || 0) !== (decoded.tokenVersion || 0)) {
    throw new AppError('Session has been invalidated. Please log in again.', 401);
  }

  req.user = sanitizeUser(user);

  if (user.role === 'teacher') {
    req.teacherProfile = store.teachers.find((t) => t.user === user._id) || null;
  } else if (user.role === 'student') {
    req.studentProfile = store.students.find((s) => s.user === user._id) || null;
  }

  next();
});

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError('Forbidden: you do not have permission to access this resource.', 403);
    }
    next();
  };
};
