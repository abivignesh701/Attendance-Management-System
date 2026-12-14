import {
  getStore,
  populateAttendance,
  populateClass,
  populateStudent,
} from '../repositories/memoryStore.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getTodayKey } from '../utils/dateUtils.js';
import {
  buildClassBreakdown,
  buildDepartmentBreakdown,
  buildMonthlyBreakdown,
  calculateAttendanceStats,
} from '../services/attendanceService.js';

export const getAdminDashboard = asyncHandler(async (req, res) => {
  const store = getStore();
  const todayKey = getTodayKey();

  const allAttendance = store.attendance;
  const todayAttendance = allAttendance.filter((a) => a.dateKey === todayKey);

  const overallStats = calculateAttendanceStats(allAttendance);
  const todayStats = calculateAttendanceStats(todayAttendance);
  const monthlyTrends = buildMonthlyBreakdown(allAttendance);
  const classComparison = buildClassBreakdown(allAttendance);
  const departmentComparison = buildDepartmentBreakdown(allAttendance);

  res.status(200).json({
    success: true,
    stats: {
      totalStudents: store.students.length,
      totalTeachers: store.teachers.length,
      totalClasses: store.classes.length,
      totalDepartments: store.departments.length,
      overallPercentage: overallStats.percentage,
      totalRecords: overallStats.total,
      presentCount: overallStats.present,
      absentCount: overallStats.absent,
      lateCount: overallStats.late,
      today: {
        date: todayKey,
        ...todayStats,
      },
    },
    monthlyTrends,
    classComparison,
    departmentComparison,
  });
});

export const getTeacherDashboard = asyncHandler(async (req, res) => {
  if (!req.teacherProfile) {
    throw new AppError('Teacher profile not found.', 404);
  }

  const store = getStore();
  const todayKey = getTodayKey();

  const classes = store.classes
    .filter((c) => c.teacher === req.teacherProfile._id)
    .map(populateClass)
    .sort((a, b) => a.name.localeCompare(b.name));

  const classIds = new Set(classes.map((c) => c._id));
  const totalStudents = store.students.filter((s) => classIds.has(s.classId)).length;

  const allAttendance = store.attendance.filter((a) => classIds.has(a.classId));
  const todayAttendance = allAttendance.filter((a) => a.dateKey === todayKey);

  const overallStats = calculateAttendanceStats(allAttendance);
  const todayStats = calculateAttendanceStats(todayAttendance);
  const monthlyTrends = buildMonthlyBreakdown(allAttendance);
  const classBreakdown = buildClassBreakdown(allAttendance);

  res.status(200).json({
    success: true,
    stats: {
      assignedClasses: classes.length,
      totalStudents,
      overallPercentage: overallStats.percentage,
      presentCount: overallStats.present,
      absentCount: overallStats.absent,
      lateCount: overallStats.late,
      today: {
        date: todayKey,
        ...todayStats,
      },
    },
    classes,
    classBreakdown,
    monthlyTrends,
  });
});

export const getStudentDashboard = asyncHandler(async (req, res) => {
  if (!req.studentProfile) {
    throw new AppError('Student profile not found.', 404);
  }

  const store = getStore();
  const student = populateStudent(req.studentProfile);

  const rawRecords = store.attendance
    .filter((a) => a.student === student._id)
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  const records = rawRecords.map(populateAttendance);
  const stats = calculateAttendanceStats(rawRecords);
  const monthlySummary = buildMonthlyBreakdown(rawRecords);

  res.status(200).json({
    success: true,
    student,
    stats,
    monthlySummary,
    recentAttendance: records.slice(0, 12),
  });
});
