import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import Student from '../models/Student.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const filter = {};
  if (role && ['admin', 'teacher', 'student'].includes(role)) {
    filter.role = role;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    count: users.length,
    users,
  });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, role, isActive, password } = req.body;

  const user = await User.findById(id).select('+password');
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (req.user._id.toString() === id && isActive === false) {
    throw new AppError('You cannot deactivate your own administrator account.', 400);
  }

  if (name !== undefined) user.name = String(name).trim();
  if (email !== undefined) user.email = String(email).trim().toLowerCase();
  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = Boolean(isActive);
  if (password && String(password).trim().length >= 6) {
    user.password = String(password);
  } else if (password && String(password).trim().length > 0) {
    throw new AppError('Password must be at least 6 characters.', 400);
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: 'User updated successfully.',
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
    },
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (req.user._id.toString() === id) {
    throw new AppError('You cannot delete your own account.', 400);
  }

  const user = await User.findById(id);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  await Teacher.deleteOne({ user: user._id });
  await Student.deleteOne({ user: user._id });
  await User.deleteOne({ _id: user._id });

  res.status(200).json({
    success: true,
    message: 'User deleted successfully.',
  });
});
