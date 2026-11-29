import User from '../models/User.js';
import Student from '../models/Student.js';
import Department from '../models/Department.js';
import ClassModel from '../models/Class.js';
import Attendance from '../models/Attendance.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getStudents = asyncHandler(async (req, res) => {
  const { departmentId, classId, search, page = 1, limit = 100 } = req.query;
  const filter = {};

  if (departmentId) filter.department = departmentId;
  if (classId) filter.classId = classId;

  if (req.user.role === 'teacher') {
    if (!req.teacherProfile) {
      return res.status(200).json({ success: true, count: 0, total: 0, students: [] });
    }
    const assignedClasses = await ClassModel.find({ teacher: req.teacherProfile._id }).select('_id');
    const allowedClassIds = assignedClasses.map((c) => c._id.toString());

    if (classId) {
      if (!allowedClassIds.includes(String(classId))) {
        throw new AppError('You are not assigned to this class.', 403);
      }
      filter.classId = classId;
    } else {
      filter.classId = { $in: allowedClassIds };
    }
  } else if (req.user.role === 'student') {
    if (!req.studentProfile) {
      throw new AppError('Student profile not found.', 404);
    }
    filter._id = req.studentProfile._id;
  }

  let students = await Student.find(filter)
    .populate('user', 'name email role isActive')
    .populate('department', 'name code')
    .populate('classId', 'name code semester')
    .sort({ rollNumber: 1 });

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

  if (req.user.role === 'student' && req.studentProfile?._id.toString() !== id) {
    throw new AppError('You can only view your own student profile.', 403);
  }

  const student = await Student.findById(id)
    .populate('user', 'name email role isActive')
    .populate('department', 'name code')
    .populate('classId', 'name code semester');

  if (!student) {
    throw new AppError('Student not found.', 404);
  }

  if (req.user.role === 'teacher') {
    const assigned = await ClassModel.exists({
      _id: student.classId?._id,
      teacher: req.teacherProfile?._id,
    });
    if (!assigned) {
      throw new AppError('You are not authorized to view this student.', 403);
    }
  }

  res.status(200).json({
    success: true,
    student,
  });
});

export const createStudent = asyncHandler(async (req, res) => {
  const { name, email, password, rollNumber, departmentId, classId, semester, phone } = req.body;

  if (!name || !email || !password || !rollNumber || !departmentId) {
    throw new AppError('Name, email, password, roll number, and department are required.', 400);
  }

  const dept = await Department.findById(departmentId);
  if (!dept) throw new AppError('Selected department not found.', 404);

  if (classId) {
    const cls = await ClassModel.findById(classId);
    if (!cls) throw new AppError('Selected class not found.', 404);
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    throw new AppError('A user with this email already exists.', 409);
  }

  const normalizedRoll = String(rollNumber).trim().toUpperCase();
  if (await Student.exists({ rollNumber: normalizedRoll })) {
    throw new AppError('A student with this roll number already exists.', 409);
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
    role: 'student',
  });

  let student;
  try {
    student = await Student.create({
      user: user._id,
      rollNumber: normalizedRoll,
      department: departmentId,
      classId: classId || null,
      semester: semester ? Number(semester) : 1,
      phone: phone ? String(phone).trim() : '',
    });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  const populated = await Student.findById(student._id)
    .populate('user', 'name email role isActive')
    .populate('department', 'name code')
    .populate('classId', 'name code semester');

  res.status(201).json({
    success: true,
    message: 'Student created successfully.',
    student: populated,
  });
});

export const updateStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, rollNumber, departmentId, classId, semester, phone, isActive, password } = req.body;

  const student = await Student.findById(id);
  if (!student) throw new AppError('Student not found.', 404);

  const user = await User.findById(student.user).select('+password');
  if (!user) throw new AppError('Linked user account not found.', 404);

  if (departmentId) {
    const dept = await Department.findById(departmentId);
    if (!dept) throw new AppError('Selected department not found.', 404);
    student.department = departmentId;
  }

  if (classId !== undefined) {
    if (classId) {
      const cls = await ClassModel.findById(classId);
      if (!cls) throw new AppError('Selected class not found.', 404);
      student.classId = classId;
    } else {
      student.classId = null;
    }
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

  if (rollNumber !== undefined) student.rollNumber = String(rollNumber).trim().toUpperCase();
  if (semester !== undefined) student.semester = Number(semester);
  if (phone !== undefined) student.phone = String(phone).trim();

  await user.save();
  await student.save();

  const populated = await Student.findById(student._id)
    .populate('user', 'name email role isActive')
    .populate('department', 'name code')
    .populate('classId', 'name code semester');

  res.status(200).json({
    success: true,
    message: 'Student updated successfully.',
    student: populated,
  });
});

export const deleteStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const student = await Student.findById(id);
  if (!student) throw new AppError('Student not found.', 404);

  await Attendance.deleteMany({ student: student._id });
  await Student.deleteOne({ _id: student._id });
  await User.deleteOne({ _id: student.user });

  res.status(200).json({
    success: true,
    message: 'Student deleted successfully.',
  });
});

export const assignClassToStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { classId } = req.body;

  const student = await Student.findById(id);
  if (!student) throw new AppError('Student not found.', 404);

  if (classId) {
    const cls = await ClassModel.findById(classId);
    if (!cls) throw new AppError('Class not found.', 404);
    student.classId = cls._id;
    student.department = cls.department;
  } else {
    student.classId = null;
  }

  await student.save();

  const populated = await Student.findById(student._id)
    .populate('user', 'name email role isActive')
    .populate('department', 'name code')
    .populate('classId', 'name code semester');

  res.status(200).json({
    success: true,
    message: 'Student class assignment updated.',
    student: populated,
  });
});
