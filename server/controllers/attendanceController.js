import Attendance from '../models/Attendance.js';
import ClassModel from '../models/Class.js';
import Student from '../models/Student.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { normalizeDate } from '../utils/dateUtils.js';
import {
  buildClassBreakdown,
  buildMonthlyBreakdown,
  calculateAttendanceStats,
  formatAttendanceCsv,
} from '../services/attendanceService.js';

const VALID_STATUSES = ['Present', 'Absent', 'Late'];

const ensureTeacherClassAccess = async (req, classId) => {
  if (req.user.role !== 'teacher') return;
  if (!req.teacherProfile) {
    throw new AppError('Teacher profile not found.', 403);
  }
  const ownsClass = await ClassModel.exists({
    _id: classId,
    teacher: req.teacherProfile._id,
  });
  if (!ownsClass) {
    throw new AppError('Forbidden: you are not assigned to this class.', 403);
  }
};

export const markAttendance = asyncHandler(async (req, res) => {
  const { classId, date: rawDate, records, studentId, status, remarks } = req.body;

  if (!classId) {
    throw new AppError('classId is required.', 400);
  }

  const classDoc = await ClassModel.findById(classId);
  if (!classDoc) {
    throw new AppError('Class not found.', 404);
  }

  await ensureTeacherClassAccess(req, classId);

  const { date, dateKey } = normalizeDate(rawDate);

  const entries = Array.isArray(records)
    ? records
    : studentId
      ? [{ studentId, status, remarks }]
      : [];

  if (entries.length === 0) {
    throw new AppError('At least one attendance record is required.', 400);
  }

  const seenStudents = new Set();
  for (const item of entries) {
    if (!item.studentId) {
      throw new AppError('Each attendance record must include studentId.', 400);
    }
    if (!VALID_STATUSES.includes(item.status)) {
      throw new AppError(`Invalid status "${item.status}". Must be Present, Absent, or Late.`, 400);
    }
    if (seenStudents.has(String(item.studentId))) {
      throw new AppError('Duplicate studentId found within submission payload.', 400);
    }
    seenStudents.add(String(item.studentId));
  }

  const studentIds = Array.from(seenStudents);
  const students = await Student.find({ _id: { $in: studentIds } });
  if (students.length !== studentIds.length) {
    throw new AppError('One or more student IDs do not exist.', 404);
  }

  for (const stu of students) {
    if (!stu.classId || stu.classId.toString() !== classDoc._id.toString()) {
      throw new AppError(`Student ${stu.rollNumber} is not assigned to this class.`, 400);
    }
  }

  const existing = await Attendance.find({
    classId: classDoc._id,
    dateKey,
    student: { $in: studentIds },
  }).populate({ path: 'student', select: 'rollNumber' });

  if (existing.length > 0) {
    const rolls = existing.map((e) => e.student?.rollNumber || e.student).join(', ');
    throw new AppError(
      `Attendance already exists for ${dateKey} in class ${classDoc.code} for student(s): ${rolls}. Use update to modify existing records.`,
      409
    );
  }

  const docs = entries.map((item) => ({
    student: item.studentId,
    classId: classDoc._id,
    department: classDoc.department,
    markedBy: req.user._id,
    teacher: req.teacherProfile ? req.teacherProfile._id : classDoc.teacher || null,
    date,
    dateKey,
    status: item.status,
    remarks: item.remarks ? String(item.remarks).trim() : '',
  }));

  const created = await Attendance.insertMany(docs);

  res.status(201).json({
    success: true,
    message: `Attendance marked for ${created.length} student(s) on ${dateKey}.`,
    count: created.length,
    records: created,
  });
});

export const updateAttendance = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, remarks } = req.body;

  const record = await Attendance.findById(id);
  if (!record) {
    throw new AppError('Attendance record not found.', 404);
  }

  await ensureTeacherClassAccess(req, record.classId);

  if (status !== undefined) {
    if (!VALID_STATUSES.includes(status)) {
      throw new AppError('Status must be Present, Absent, or Late.', 400);
    }
    record.status = status;
  }

  if (remarks !== undefined) {
    record.remarks = String(remarks).trim();
  }

  record.markedBy = req.user._id;
  await record.save();

  const populated = await Attendance.findById(record._id)
    .populate({ path: 'student', populate: { path: 'user', select: 'name email' } })
    .populate('classId', 'name code')
    .populate('department', 'name code')
    .populate('markedBy', 'name email role');

  res.status(200).json({
    success: true,
    message: 'Attendance record updated successfully.',
    record: populated,
  });
});

const buildAttendanceQueryFilter = async (req) => {
  const { date, startDate, endDate, classId, departmentId, studentId, status } = req.query;
  const filter = {};

  if (status && VALID_STATUSES.includes(status)) {
    filter.status = status;
  }
  if (departmentId) filter.department = departmentId;
  if (classId) filter.classId = classId;
  if (studentId) filter.student = studentId;

  if (date) {
    filter.dateKey = normalizeDate(date).dateKey;
  } else if (startDate || endDate) {
    filter.dateKey = {};
    if (startDate) filter.dateKey.$gte = normalizeDate(startDate).dateKey;
    if (endDate) filter.dateKey.$lte = normalizeDate(endDate).dateKey;
  }

  if (req.user.role === 'student') {
    if (!req.studentProfile) {
      throw new AppError('Student profile not found.', 404);
    }
    if (studentId && studentId !== req.studentProfile._id.toString()) {
      throw new AppError('Forbidden: you can only view your own attendance records.', 403);
    }
    filter.student = req.studentProfile._id;
  } else if (req.user.role === 'teacher') {
    if (!req.teacherProfile) {
      filter.classId = { $in: [] };
      return filter;
    }
    const assigned = await ClassModel.find({ teacher: req.teacherProfile._id }).select('_id');
    const allowedIds = assigned.map((c) => c._id.toString());
    if (classId) {
      if (!allowedIds.includes(String(classId))) {
        throw new AppError('Forbidden: you are not assigned to this class.', 403);
      }
      filter.classId = classId;
    } else {
      filter.classId = { $in: allowedIds };
    }
  }

  return filter;
};

export const getAttendance = asyncHandler(async (req, res) => {
  const filter = await buildAttendanceQueryFilter(req);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 50));

  const [total, records] = await Promise.all([
    Attendance.countDocuments(filter),
    Attendance.find(filter)
      .populate({ path: 'student', populate: { path: 'user', select: 'name email' } })
      .populate('classId', 'name code semester')
      .populate('department', 'name code')
      .populate('markedBy', 'name email role')
      .sort({ dateKey: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ]);

  res.status(200).json({
    success: true,
    count: records.length,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
    records,
  });
});

export const getStudentAttendanceHistory = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  if (req.user.role === 'student') {
    if (!req.studentProfile || req.studentProfile._id.toString() !== studentId) {
      throw new AppError('Forbidden: you can only access your own attendance history.', 403);
    }
  }

  const student = await Student.findById(studentId)
    .populate('user', 'name email')
    .populate('department', 'name code')
    .populate('classId', 'name code semester');

  if (!student) {
    throw new AppError('Student not found.', 404);
  }

  if (req.user.role === 'teacher') {
    const ownsClass = await ClassModel.exists({
      _id: student.classId?._id,
      teacher: req.teacherProfile?._id,
    });
    if (!ownsClass) {
      throw new AppError('Forbidden: student is not in your assigned classes.', 403);
    }
  }

  const filter = { student: student._id };
  if (req.query.startDate || req.query.endDate) {
    filter.dateKey = {};
    if (req.query.startDate) filter.dateKey.$gte = normalizeDate(req.query.startDate).dateKey;
    if (req.query.endDate) filter.dateKey.$lte = normalizeDate(req.query.endDate).dateKey;
  }

  const records = await Attendance.find(filter)
    .populate('classId', 'name code')
    .populate('department', 'name code')
    .populate('markedBy', 'name')
    .sort({ dateKey: -1 });

  const stats = calculateAttendanceStats(records);
  const monthlySummary = buildMonthlyBreakdown(records);

  res.status(200).json({
    success: true,
    student,
    stats,
    monthlySummary,
    records,
  });
});

export const getAttendanceReport = asyncHandler(async (req, res) => {
  const filter = await buildAttendanceQueryFilter(req);

  const records = await Attendance.find(filter)
    .populate({ path: 'student', populate: { path: 'user', select: 'name email' } })
    .populate('classId', 'name code')
    .populate('department', 'name code')
    .populate('markedBy', 'name email')
    .sort({ dateKey: -1, createdAt: -1 });

  if (req.query.format === 'csv') {
    const csv = formatAttendanceCsv(records);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="attendance-report.csv"');
    return res.status(200).send(csv);
  }

  const summary = calculateAttendanceStats(records);
  const monthlySummary = buildMonthlyBreakdown(records);
  const classBreakdown = await buildClassBreakdown(filter);

  const studentMap = new Map();
  for (const r of records) {
    const sid = r.student?._id?.toString();
    if (!sid) continue;
    if (!studentMap.has(sid)) {
      studentMap.set(sid, {
        studentId: sid,
        rollNumber: r.student.rollNumber,
        name: r.student.user?.name || 'Unknown',
        className: r.classId?.name || '-',
        departmentName: r.department?.name || '-',
        present: 0,
        absent: 0,
        late: 0,
        total: 0,
      });
    }
    const row = studentMap.get(sid);
    row.total += 1;
    if (r.status === 'Present') row.present += 1;
    else if (r.status === 'Absent') row.absent += 1;
    else if (r.status === 'Late') row.late += 1;
  }

  const studentBreakdown = Array.from(studentMap.values()).map((s) => ({
    ...s,
    percentage: s.total > 0 ? Number((((s.present + s.late) / s.total) * 100).toFixed(1)) : 0,
  }));

  res.status(200).json({
    success: true,
    summary,
    monthlySummary,
    classBreakdown,
    studentBreakdown,
    records,
  });
});
