import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Teacher from '../models/Teacher.js';
import ClassModel from '../models/Class.js';
import Student from '../models/Student.js';
import Attendance from '../models/Attendance.js';
import { normalizeDate } from './dateUtils.js';

dotenv.config();

const seedData = async () => {
  await connectDB();

  await Promise.all([
    Attendance.deleteMany({}),
    Student.deleteMany({}),
    ClassModel.deleteMany({}),
    Teacher.deleteMany({}),
    Department.deleteMany({}),
    User.deleteMany({}),
  ]);

  const [csDept, ecDept, itDept] = await Department.create([
    {
      name: 'Computer Science & Engineering',
      code: 'CSE',
      headOfDepartment: 'Dr. Kavitha Raman',
      description: 'Core computing, algorithms, and software systems.',
    },
    {
      name: 'Electronics & Communication',
      code: 'ECE',
      headOfDepartment: 'Dr. Arvind Menon',
      description: 'Embedded systems, VLSI, and signal processing.',
    },
    {
      name: 'Information Technology',
      code: 'IT',
      headOfDepartment: 'Prof. Meera Nair',
      description: 'Cloud infrastructure, web technologies, and data engineering.',
    },
  ]);

  const adminUser = await User.create({
    name: 'Dr. Vigneshwar S',
    email: 'admin@campus.edu',
    password: 'Password@123',
    role: 'admin',
  });

  const teacherUsers = await User.create([
    { name: 'Prof. Ananya Sharma', email: 'teacher@campus.edu', password: 'Password@123', role: 'teacher' },
    { name: 'Prof. Karthik Raj', email: 'karthik@campus.edu', password: 'Password@123', role: 'teacher' },
  ]);

  const [teacher1, teacher2] = await Teacher.create([
    {
      user: teacherUsers[0]._id,
      employeeId: 'FAC-101',
      department: csDept._id,
      phone: '9876543210',
      specialization: 'Distributed Systems',
    },
    {
      user: teacherUsers[1]._id,
      employeeId: 'FAC-102',
      department: ecDept._id,
      phone: '9876543211',
      specialization: 'Digital Signal Processing',
    },
  ]);

  const [classCseA, classCseB, classEceA] = await ClassModel.create([
    { name: 'CSE Semester 5 - Section A', code: 'CSE5A', department: csDept._id, teacher: teacher1._id, semester: 5, academicYear: '2026-2027' },
    { name: 'CSE Semester 3 - Section B', code: 'CSE3B', department: csDept._id, teacher: teacher1._id, semester: 3, academicYear: '2026-2027' },
    { name: 'ECE Semester 5 - Section A', code: 'ECE5A', department: ecDept._id, teacher: teacher2._id, semester: 5, academicYear: '2026-2027' },
  ]);

  // Also ensure IT dept is referenced cleanly if needed; let's create 6 students across classes
  const studentInputs = [
    { name: 'Aarav Patel', email: 'student@campus.edu', rollNumber: '24CSE001', department: csDept._id, classId: classCseA._id, semester: 5 },
    { name: 'Diya Krishnan', email: 'diya@campus.edu', rollNumber: '24CSE002', department: csDept._id, classId: classCseA._id, semester: 5 },
    { name: 'Rohan Verma', email: 'rohan@campus.edu', rollNumber: '24CSE003', department: csDept._id, classId: classCseA._id, semester: 5 },
    { name: 'Sneha Iyer', email: 'sneha@campus.edu', rollNumber: '25CSE014', department: csDept._id, classId: classCseB._id, semester: 3 },
    { name: 'Vikram Das', email: 'vikram@campus.edu', rollNumber: '25CSE015', department: csDept._id, classId: classCseB._id, semester: 3 },
    { name: 'Neha Kulkarni', email: 'neha@campus.edu', rollNumber: '24ECE008', department: ecDept._id, classId: classEceA._id, semester: 5 },
    { name: 'Pranav Joshi', email: 'pranav@campus.edu', rollNumber: '24IT004', department: itDept._id, classId: classCseB._id, semester: 3 },
  ];

  const createdStudents = [];
  for (const item of studentInputs) {
    const user = await User.create({
      name: item.name,
      email: item.email,
      password: 'Password@123',
      role: 'student',
    });
    const student = await Student.create({
      user: user._id,
      rollNumber: item.rollNumber,
      department: item.department,
      classId: item.classId,
      semester: item.semester,
      phone: '9000000000',
    });
    createdStudents.push(student);
  }

  // Generate attendance for the past 18 weekdays across classes (spanning current and previous month)
  const attendanceDocs = [];
  const today = new Date();
  let dayOffset = 1;
  let generatedDays = 0;

  while (generatedDays < 16) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - dayOffset);
    dayOffset += 1;
    const dow = d.getUTCDay();
    if (dow === 0 || dow === 6) continue;

    const { date, dateKey } = normalizeDate(d.toISOString().slice(0, 10));

    createdStudents.forEach((stu, idx) => {
      const mod = (generatedDays + idx) % 10;
      let status = 'Present';
      let remarks = '';
      if (mod === 2) {
        status = 'Absent';
        remarks = 'Medical leave';
      } else if (mod === 7) {
        status = 'Late';
        remarks = 'Arrived 10 mins late';
      }

      const assignedTeacher =
        stu.classId.toString() === classEceA._id.toString() ? teacher2 : teacher1;
      const markerUser =
        stu.classId.toString() === classEceA._id.toString() ? teacherUsers[1] : teacherUsers[0];

      attendanceDocs.push({
        student: stu._id,
        classId: stu.classId,
        department: stu.department,
        markedBy: markerUser._id || adminUser._id,
        teacher: assignedTeacher._id,
        date,
        dateKey,
        status,
        remarks,
      });
    });

    generatedDays += 1;
  }

  await Attendance.insertMany(attendanceDocs);

  console.log('Seed completed successfully:');
  console.log(`- Departments: 3`);
  console.log(`- Teachers: 2`);
  console.log(`- Classes: 3`);
  console.log(`- Students: ${createdStudents.length}`);
  console.log(`- Attendance records: ${attendanceDocs.length}`);
  console.log('Demo accounts (password: Password@123):');
  console.log('  Admin:   admin@campus.edu');
  console.log('  Teacher: teacher@campus.edu');
  console.log('  Student: student@campus.edu');

  await mongoose.connection.close();
};

seedData().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.connection.close();
  process.exit(1);
});
