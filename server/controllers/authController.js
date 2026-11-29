import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import Student from '../models/Student.js';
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

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(String(password)))) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account is deactivated. Please contact an administrator.', 403);
  }

  let profile = null;
  if (user.role === 'teacher') {
    profile = await Teacher.findOne({ user: user._id }).populate('department', 'name code');
  } else if (user.role === 'student') {
    profile = await Student.findOne({ user: user._id })
      .populate('department', 'name code')
      .populate('classId', 'name code semester');
  }

  const token = signToken(user);

  res.status(200).json({
    success: true,
    token,
    user: formatUserResponse(user, profile),
  });
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required.', 400);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('A user with this email already exists.', 409);
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
    role: role || 'student',
  });

  res.status(201).json({
    success: true,
    message: 'User registered successfully.',
    user: formatUserResponse(user),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  let profile = null;
  if (req.user.role === 'teacher') {
    profile = await Teacher.findOne({ user: req.user._id }).populate('department', 'name code');
  } else if (req.user.role === 'student') {
    profile = await Student.findOne({ user: req.user._id })
      .populate('department', 'name code')
      .populate('classId', 'name code semester');
  }

  res.status(200).json({
    success: true,
    user: formatUserResponse(req.user, profile),
  });
});

export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});
