import ClassModel from '../models/Class.js';
import Department from '../models/Department.js';
import Teacher from '../models/Teacher.js';
import Student from '../models/Student.js';
import Attendance from '../models/Attendance.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getClasses = asyncHandler(async (req, res) => {
  const { departmentId, search } = req.query;
  const filter = {};

  if (departmentId) filter.department = departmentId;

  if (req.user.role === 'teacher') {
    if (!req.teacherProfile) {
      return res.status(200).json({ success: true, count: 0, classes: [] });
    }
    filter.teacher = req.teacherProfile._id;
  } else if (req.user.role === 'student') {
    if (!req.studentProfile?.classId) {
      return res.status(200).json({ success: true, count: 0, classes: [] });
    }
    filter._id = req.studentProfile.classId;
  }

  let classes = await ClassModel.find(filter)
    .populate('department', 'name code')
    .populate({
      path: 'teacher',
      populate: { path: 'user', select: 'name email' },
    })
    .sort({ name: 1 });

  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    classes = classes.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.code.toLowerCase().includes(term) ||
        c.department?.name?.toLowerCase().includes(term)
    );
  }

  const enriched = await Promise.all(
    classes.map(async (cls) => {
      const studentCount = await Student.countDocuments({ classId: cls._id });
      return { ...cls.toObject(), studentCount };
    })
  );

  res.status(200).json({
    success: true,
    count: enriched.length,
    classes: enriched,
  });
});

export const createClass = asyncHandler(async (req, res) => {
  const { name, code, departmentId, teacherId, semester, academicYear } = req.body;

  if (!name || !code || !departmentId) {
    throw new AppError('Class name, code, and department are required.', 400);
  }

  const dept = await Department.findById(departmentId);
  if (!dept) throw new AppError('Selected department not found.', 404);

  if (teacherId) {
    const teacher = await Teacher.findById(teacherId);
    if (!teacher) throw new AppError('Selected teacher not found.', 404);
  }

  const created = await ClassModel.create({
    name: String(name).trim(),
    code: String(code).trim().toUpperCase(),
    department: departmentId,
    teacher: teacherId || null,
    semester: semester ? Number(semester) : 1,
    academicYear: academicYear ? String(academicYear).trim() : '2026-2027',
  });

  const populated = await ClassModel.findById(created._id)
    .populate('department', 'name code')
    .populate({ path: 'teacher', populate: { path: 'user', select: 'name email' } });

  res.status(201).json({
    success: true,
    message: 'Class created successfully.',
    classItem: { ...populated.toObject(), studentCount: 0 },
  });
});

export const updateClass = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, code, departmentId, teacherId, semester, academicYear } = req.body;

  const classDoc = await ClassModel.findById(id);
  if (!classDoc) throw new AppError('Class not found.', 404);

  if (departmentId) {
    const dept = await Department.findById(departmentId);
    if (!dept) throw new AppError('Selected department not found.', 404);
    classDoc.department = departmentId;
  }

  if (teacherId !== undefined) {
    if (teacherId) {
      const teacher = await Teacher.findById(teacherId);
      if (!teacher) throw new AppError('Selected teacher not found.', 404);
      classDoc.teacher = teacherId;
    } else {
      classDoc.teacher = null;
    }
  }

  if (name !== undefined) classDoc.name = String(name).trim();
  if (code !== undefined) classDoc.code = String(code).trim().toUpperCase();
  if (semester !== undefined) classDoc.semester = Number(semester);
  if (academicYear !== undefined) classDoc.academicYear = String(academicYear).trim();

  await classDoc.save();

  const populated = await ClassModel.findById(classDoc._id)
    .populate('department', 'name code')
    .populate({ path: 'teacher', populate: { path: 'user', select: 'name email' } });

  const studentCount = await Student.countDocuments({ classId: classDoc._id });

  res.status(200).json({
    success: true,
    message: 'Class updated successfully.',
    classItem: { ...populated.toObject(), studentCount },
  });
});

export const deleteClass = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const classDoc = await ClassModel.findById(id);
  if (!classDoc) throw new AppError('Class not found.', 404);

  await Student.updateMany({ classId: id }, { $set: { classId: null } });
  await Attendance.deleteMany({ classId: id });
  await ClassModel.deleteOne({ _id: id });

  res.status(200).json({
    success: true,
    message: 'Class deleted successfully.',
  });
});

export const assignStudentsToClass = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { studentIds } = req.body;

  if (!Array.isArray(studentIds)) {
    throw new AppError('studentIds must be an array.', 400);
  }

  const classDoc = await ClassModel.findById(id);
  if (!classDoc) throw new AppError('Class not found.', 404);

  if (studentIds.length > 0) {
    await Student.updateMany(
      { _id: { $in: studentIds } },
      { $set: { classId: classDoc._id, department: classDoc.department } }
    );
  }

  const assignedCount = await Student.countDocuments({ classId: classDoc._id });

  res.status(200).json({
    success: true,
    message: 'Students assigned to class successfully.',
    assignedCount,
  });
});
