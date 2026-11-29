import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import ClassModel from '../models/Class.js';
import Department from '../models/Department.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getTeachers = asyncHandler(async (req, res) => {
  const { departmentId, search } = req.query;
  const filter = {};
  if (departmentId) filter.department = departmentId;

  let teachers = await Teacher.find(filter)
    .populate('user', 'name email role isActive')
    .populate('department', 'name code')
    .sort({ createdAt: -1 });

  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    teachers = teachers.filter(
      (t) =>
        t.employeeId.toLowerCase().includes(term) ||
        t.user?.name?.toLowerCase().includes(term) ||
        t.user?.email?.toLowerCase().includes(term)
    );
  }

  const withClasses = await Promise.all(
    teachers.map(async (t) => {
      const classes = await ClassModel.find({ teacher: t._id }).select('name code semester');
      return { ...t.toObject(), assignedClasses: classes };
    })
  );

  res.status(200).json({
    success: true,
    count: withClasses.length,
    teachers: withClasses,
  });
});

export const createTeacher = asyncHandler(async (req, res) => {
  const { name, email, password, employeeId, departmentId, phone, specialization } = req.body;

  if (!name || !email || !password || !employeeId || !departmentId) {
    throw new AppError('Name, email, password, employee ID, and department are required.', 400);
  }

  const dept = await Department.findById(departmentId);
  if (!dept) {
    throw new AppError('Selected department not found.', 404);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    throw new AppError('A user with this email already exists.', 409);
  }

  const normalizedEmpId = String(employeeId).trim().toUpperCase();
  if (await Teacher.exists({ employeeId: normalizedEmpId })) {
    throw new AppError('A teacher with this employee ID already exists.', 409);
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
    role: 'teacher',
  });

  let teacher;
  try {
    teacher = await Teacher.create({
      user: user._id,
      employeeId: normalizedEmpId,
      department: departmentId,
      phone: phone ? String(phone).trim() : '',
      specialization: specialization ? String(specialization).trim() : '',
    });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  const populated = await Teacher.findById(teacher._id)
    .populate('user', 'name email role isActive')
    .populate('department', 'name code');

  res.status(201).json({
    success: true,
    message: 'Teacher created successfully.',
    teacher: populated,
  });
});

export const updateTeacher = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, employeeId, departmentId, phone, specialization, isActive, password } = req.body;

  const teacher = await Teacher.findById(id);
  if (!teacher) {
    throw new AppError('Teacher not found.', 404);
  }

  const user = await User.findById(teacher.user).select('+password');
  if (!user) {
    throw new AppError('Linked user account not found.', 404);
  }

  if (departmentId) {
    const dept = await Department.findById(departmentId);
    if (!dept) throw new AppError('Selected department not found.', 404);
    teacher.department = departmentId;
  }

  if (name !== undefined) user.name = String(name).trim();
  if (email !== undefined) user.email = String(email).trim().toLowerCase();
  if (isActive !== undefined) user.isActive = Boolean(isActive);
  if (password && String(password).trim().length > 0) {
    if (String(password).trim().length < 6) {
      throw new AppError('Password must be at least 6 characters.', 400);
    }
    user.password = String(password);
  }

  if (employeeId !== undefined) teacher.employeeId = String(employeeId).trim().toUpperCase();
  if (phone !== undefined) teacher.phone = String(phone).trim();
  if (specialization !== undefined) teacher.specialization = String(specialization).trim();

  await user.save();
  await teacher.save();

  const populated = await Teacher.findById(teacher._id)
    .populate('user', 'name email role isActive')
    .populate('department', 'name code');

  res.status(200).json({
    success: true,
    message: 'Teacher updated successfully.',
    teacher: populated,
  });
});

export const deleteTeacher = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const teacher = await Teacher.findById(id);
  if (!teacher) {
    throw new AppError('Teacher not found.', 404);
  }

  await ClassModel.updateMany({ teacher: teacher._id }, { $set: { teacher: null } });
  await Teacher.deleteOne({ _id: teacher._id });
  await User.deleteOne({ _id: teacher.user });

  res.status(200).json({
    success: true,
    message: 'Teacher deleted successfully.',
  });
});
