import {
  generateId,
  getStore,
  populateAttendance,
} from '../repositories/memoryStore.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { normalizeDate } from '../utils/dateUtils.js';
import {
  buildClassBreakdown,
  buildDepartmentBreakdown,
  buildMonthlyBreakdown,
  calculateAttendanceStats,
  formatAttendanceCsv,
} from '../services/attendanceService.js';

const VALID_STATUSES = ['Present', 'Absent', 'Late'];

const ensureTeacherClassAccess = (req, classId) => {
  if (req.user.role !== 'teacher') return;
  if (!req.teacherProfile) {
    throw new AppError('Teacher profile not found.', 403);
  }
  const store = getStore();
  const ownsClass = store.classes.some(
    (c) => c._id === classId && c.teacher === req.teacherProfile._id
  );
  if (!ownsClass) {
    throw new AppError('Forbidden: you are not assigned to this class.', 403);
  }
};

export const markAttendance = asyncHandler(async (req, res) => {
  const { classId, date: rawDate, records, studentId, status, remarks } = req.body;

  if (!classId) {
    throw new AppError('classId is required.', 400);
  }

  const store = getStore();
  const classDoc = store.classes.find((c) => c._id === classId);
  if (!classDoc) {
    throw new AppError('Class not found.', 404);
  }

  ensureTeacherClassAccess(req, classId);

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
  const students = store.students.filter((s) => studentIds.includes(s._id));
  if (students.length !== studentIds.length) {
    throw new AppError('One or more student IDs do not exist.', 404);
  }

  for (const stu of students) {
    if (!stu.classId || stu.classId !== classDoc._id) {
      throw new AppError(`Student ${stu.rollNumber} is not assigned to this class.`, 400);
    }
  }

  const existing = store.attendance.filter(
    (a) => a.classId === classDoc._id && a.dateKey === dateKey && seenStudents.has(a.student)
  );

  if (existing.length > 0) {
    const rolls = existing
      .map((e) => store.students.find((s) => s._id === e.student)?.rollNumber || e.student)
      .join(', ');
    throw new AppError(
      `Attendance already exists for ${dateKey} in class ${classDoc.code} for student(s): ${rolls}. Use update to modify existing records.`,
      409
    );
  }

  const nowIso = new Date().toISOString();
  const created = entries.map((item) => {
    const doc = {
      _id: generateId('att'),
      student: item.studentId,
      classId: classDoc._id,
      department: classDoc.department,
      markedBy: req.user._id,
      date: date.toISOString(),
      dateKey,
      status: item.status,
      remarks: item.remarks ? String(item.remarks).trim() : '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    store.attendance.push(doc);
    return doc;
  });

  res.status(201).json({
    success: true,
    message: `Attendance marked for ${created.length} student(s) on ${dateKey}.`,
    count: created.length,
    records: created.map(populateAttendance),
  });
});

export const updateAttendance = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, remarks } = req.body;
  const store = getStore();

  const record = store.attendance.find((a) => a._id === id);
  if (!record) {
    throw new AppError('Attendance record not found.', 404);
  }

  ensureTeacherClassAccess(req, record.classId);

  if (status !== undefined) {
    if (!VALID_STATUSES.includes(status)) {
      throw new AppError('Invalid status. Must be Present, Absent, or Late.', 400);
    }
    record.status = status;
  }

  if (remarks !== undefined) {
    record.remarks = String(remarks).trim();
  }

  record.markedBy = req.user._id;
  record.updatedAt = new Date().toISOString();

  res.status(200).json({
    success: true,
    message: 'Attendance record updated successfully.',
    record: populateAttendance(record),
  });
});

const buildFilteredAttendance = (req) => {
  const { date, startDate, endDate, departmentId, classId, studentId, status } = req.query;
  const store = getStore();

  let records = [...store.attendance];

  if (req.user.role === 'teacher') {
    if (!req.teacherProfile) return [];
    const allowedIds = store.classes
      .filter((c) => c.teacher === req.teacherProfile._id)
      .map((c) => c._id);

    if (classId) {
      if (!allowedIds.includes(String(classId))) {
        throw new AppError('You are not assigned to this class.', 403);
      }
      records = records.filter((r) => r.classId === classId);
    } else {
      records = records.filter((r) => allowedIds.includes(r.classId));
    }
  } else if (req.user.role === 'student') {
    if (!req.studentProfile) {
      throw new AppError('Student profile not found.', 404);
    }
    records = records.filter((r) => r.student === req.studentProfile._id);
  } else {
    if (departmentId) records = records.filter((r) => r.department === departmentId);
    if (classId) records = records.filter((r) => r.classId === classId);
    if (studentId) records = records.filter((r) => r.student === studentId);
  }

  if (req.user.role === 'teacher' && studentId) {
    records = records.filter((r) => r.student === studentId);
  }
  if (status && VALID_STATUSES.includes(status)) {
    records = records.filter((r) => r.status === status);
  }

  if (date) {
    const { dateKey } = normalizeDate(date);
    records = records.filter((r) => r.dateKey === dateKey);
  } else {
    const startKey = startDate ? normalizeDate(startDate).dateKey : null;
    const endKey = endDate ? normalizeDate(endDate).dateKey : null;
    if (startKey) records = records.filter((r) => r.dateKey >= startKey);
    if (endKey) records = records.filter((r) => r.dateKey <= endKey);
  }

  return records.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
};

export const getAttendance = asyncHandler(async (req, res) => {
  const { page = 1, limit = 100 } = req.query;
  const rawRecords = buildFilteredAttendance(req);
  const stats = calculateAttendanceStats(rawRecords);

  const total = rawRecords.length;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.max(1, Math.min(500, Number(limit) || 100));
  const paginated = rawRecords
    .slice((pageNum - 1) * limitNum, pageNum * limitNum)
    .map(populateAttendance);

  res.status(200).json({
    success: true,
    count: paginated.length,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum) || 1,
    stats,
    records: paginated,
  });
});

export const getStudentAttendanceHistory = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const store = getStore();

  const student = store.students.find((s) => s._id === studentId);
  if (!student) throw new AppError('Student not found.', 404);

  if (req.user.role === 'student' && req.studentProfile?._id !== student._id) {
    throw new AppError('Forbidden: you can only view your own attendance history.', 403);
  }

  if (req.user.role === 'teacher') {
    ensureTeacherClassAccess(req, student.classId);
  }

  const rawRecords = store.attendance
    .filter((a) => a.student === student._id)
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  const stats = calculateAttendanceStats(rawRecords);
  const monthlySummary = buildMonthlyBreakdown(rawRecords);

  res.status(200).json({
    success: true,
    stats,
    monthlySummary,
    records: rawRecords.map(populateAttendance),
  });
});

export const getAttendanceReport = asyncHandler(async (req, res) => {
  const { format } = req.query;
  const rawRecords = buildFilteredAttendance(req);
  const populated = rawRecords.map(populateAttendance);

  if (format === 'csv') {
    const csv = formatAttendanceCsv(populated);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="attendance-report.csv"');
    return res.status(200).send(csv);
  }

  const stats = calculateAttendanceStats(rawRecords);
  const monthlyBreakdown = buildMonthlyBreakdown(rawRecords);
  const classBreakdown = buildClassBreakdown(rawRecords);
  const departmentBreakdown = buildDepartmentBreakdown(rawRecords);

  res.status(200).json({
    success: true,
    stats,
    monthlyBreakdown,
    classBreakdown,
    departmentBreakdown,
    records: populated,
  });
});
