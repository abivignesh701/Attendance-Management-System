import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import ClassModel from '../models/Class.js';
import Department from '../models/Department.js';
import Attendance from '../models/Attendance.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getTodayKey } from '../utils/dateUtils.js';
import {
  buildClassBreakdown,
  buildMonthlyBreakdown,
  calculateAttendanceStats,
} from '../services/attendanceService.js';

export const getAdminDashboard = asyncHandler(async (req, res) => {
  const todayKey = getTodayKey();

  const [
    totalStudents,
    totalTeachers,
    totalClasses,
    totalDepartments,
    allAttendance,
    todayAttendance,
    classComparison,
  ] = await Promise.all([
    Student.countDocuments(),
    Teacher.countDocuments(),
    ClassModel.countDocuments(),
    Department.countDocuments(),
    Attendance.find().select('status dateKey date').lean(),
    Attendance.find({ dateKey: todayKey }).select('status').lean(),
    buildClassBreakdown({}),
  ]);

  const overallStats = calculateAttendanceStats(allAttendance);
  const todayStats = calculateAttendanceStats(todayAttendance);
  const monthlyTrends = buildMonthlyBreakdown(allAttendance);

  res.status(200).json({
    success: true,
    stats: {
      totalStudents,
      totalTeachers,
      totalClasses,
      totalDepartments,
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
  });
});

export const getTeacherDashboard = asyncHandler(async (req, res) => {
  if (!req.teacherProfile) {
    throw new AppError('Teacher profile not found.', 404);
  }

  const todayKey = getTodayKey();
  const classes = await ClassModel.find({ teacher: req.teacherProfile._id })
    .populate('department', 'name code')
    .sort({ name: 1 });

  const classIds = classes.map((c) => c._id);

  const [totalStudents, allAttendance, todayAttendance, classBreakdown] = await Promise.all([
    Student.countDocuments({ classId: { $in: classIds } }),
    Attendance.find({ classId: { $in: classIds } }).select('status dateKey date classId').lean(),
    Attendance.find({ classId: { $in: classIds }, dateKey: todayKey }).select('status').lean(),
    buildClassBreakdown({ classId: { $in: classIds } }),
  ]);

  const overallStats = calculateAttendanceStats(allAttendance);
  const todayStats = calculateAttendanceStats(todayAttendance);
  const monthlyTrends = buildMonthlyBreakdown(allAttendance);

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

  const student = await Student.findById(req.studentProfile._id)
    .populate('user', 'name email')
    .populate('department', 'name code')
    .populate('classId', 'name code semester');

  const records = await Attendance.find({ student: student._id })
    .populate('classId', 'name code')
    .populate('markedBy', 'name')
    .sort({ dateKey: -1 });

  const stats = calculateAttendanceStats(records);
  const monthlySummary = buildMonthlyBreakdown(records);

  res.status(200).json({
    success: true,
    student,
    stats,
    monthlySummary,
    recentAttendance: records.slice(0, 10),
  });
});
