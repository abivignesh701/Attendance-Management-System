import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app.js';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Teacher from '../models/Teacher.js';
import ClassModel from '../models/Class.js';
import Student from '../models/Student.js';
import Attendance from '../models/Attendance.js';

const TEST_MONGO_URI = 'mongodb://localhost:27017/attendance_management_test';

let adminToken;
let teacherToken;
let student1Token;
let student2Token;

let deptId;
let teacherId;
let class1Id;
let class2Id;
let student1Id;
let student2Id;
let attendanceId;

describe('Attendance Management System API', () => {
  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await Promise.all([
      Attendance.deleteMany({}),
      Student.deleteMany({}),
      ClassModel.deleteMany({}),
      Teacher.deleteMany({}),
      Department.deleteMany({}),
      User.deleteMany({}),
    ]);

    await User.create({
      name: 'Test Admin',
      email: 'admin@test.edu',
      password: 'Password@123',
      role: 'admin',
    });
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  it('authenticates admin and protects private routes', async () => {
    const unauth = await request(app).get('/api/dashboard/admin');
    assert.equal(unauth.status, 401);

    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.edu', password: 'wrong' });
    assert.equal(badLogin.status, 401);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.edu', password: 'Password@123' });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    assert.equal(res.body.user.role, 'admin');
    adminToken = res.body.token;
  });

  it('supports department, teacher, class, and student CRUD flows', async () => {
    const deptRes = await request(app)
      .post('/api/departments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Computer Science', code: 'CSE', headOfDepartment: 'Dr. Rao' });
    assert.equal(deptRes.status, 201);
    deptId = deptRes.body.department._id;

    const teacherRes = await request(app)
      .post('/api/teachers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Prof. Maya',
        email: 'maya@test.edu',
        password: 'Password@123',
        employeeId: 'EMP01',
        departmentId: deptId,
        specialization: 'AI',
      });
    assert.equal(teacherRes.status, 201);
    teacherId = teacherRes.body.teacher._id;

    const class1Res = await request(app)
      .post('/api/classes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'CSE-A', code: 'CSEA', departmentId: deptId, teacherId, semester: 5 });
    assert.equal(class1Res.status, 201);
    class1Id = class1Res.body.classItem._id;

    const class2Res = await request(app)
      .post('/api/classes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'CSE-B', code: 'CSEB', departmentId: deptId, semester: 3 });
    assert.equal(class2Res.status, 201);
    class2Id = class2Res.body.classItem._id;

    const s1Res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Student One',
        email: 's1@test.edu',
        password: 'Password@123',
        rollNumber: '24CS001',
        departmentId: deptId,
        classId: class1Id,
      });
    assert.equal(s1Res.status, 201);
    student1Id = s1Res.body.student._id;

    const s2Res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Student Two',
        email: 's2@test.edu',
        password: 'Password@123',
        rollNumber: '24CS002',
        departmentId: deptId,
      });
    assert.equal(s2Res.status, 201);
    student2Id = s2Res.body.student._id;

    // Assign student 2 to class 2
    const assignRes = await request(app)
      .put(`/api/students/${student2Id}/assign-class`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ classId: class2Id });
    assert.equal(assignRes.status, 200);
    assert.equal(assignRes.body.student.classId._id, class2Id);
  });

  it('enforces role-based permissions for teachers and students', async () => {
    const tLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'maya@test.edu', password: 'Password@123' });
    assert.equal(tLogin.status, 200);
    teacherToken = tLogin.body.token;

    const s1Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 's1@test.edu', password: 'Password@123' });
    student1Token = s1Login.body.token;

    const s2Login = await request(app)
      .post('/api/auth/login')
      .send({ email: 's2@test.edu', password: 'Password@123' });
    student2Token = s2Login.body.token;

    // Teacher cannot create departments
    const forbiddenDept = await request(app)
      .post('/api/departments')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'Math', code: 'MATH' });
    assert.equal(forbiddenDept.status, 403);

    // Teacher cannot mark attendance for unassigned class2
    const forbiddenMark = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        classId: class2Id,
        date: '2026-11-28',
        records: [{ studentId: student2Id, status: 'Present' }],
      });
    assert.equal(forbiddenMark.status, 403);

    // Student cannot mark attendance
    const studentMark = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${student1Token}`)
      .send({
        classId: class1Id,
        date: '2026-11-28',
        records: [{ studentId: student1Id, status: 'Present' }],
      });
    assert.equal(studentMark.status, 403);
  });

  it('marks attendance, prevents duplicates, supports updates, and calculates percentages', async () => {
    const markRes = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        classId: class1Id,
        date: '2026-11-28',
        records: [{ studentId: student1Id, status: 'Present', remarks: 'On time' }],
      });
    assert.equal(markRes.status, 201);
    attendanceId = markRes.body.records[0]._id;

    // Duplicate prevention
    const dupRes = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        classId: class1Id,
        date: '2026-11-28',
        records: [{ studentId: student1Id, status: 'Absent' }],
      });
    assert.equal(dupRes.status, 409);

    // Mark second day as Absent
    const markDay2 = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        classId: class1Id,
        date: '2026-11-29',
        records: [{ studentId: student1Id, status: 'Absent' }],
      });
    assert.equal(markDay2.status, 201);

    // Update day 1 from Present to Late
    const updateRes = await request(app)
      .put(`/api/attendance/${attendanceId}`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ status: 'Late', remarks: 'Traffic delay' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.record.status, 'Late');

    // Student 1 can view own history (1 Late + 1 Absent = 50%)
    const histRes = await request(app)
      .get(`/api/attendance/student/${student1Id}`)
      .set('Authorization', `Bearer ${student1Token}`);
    assert.equal(histRes.status, 200);
    assert.equal(histRes.body.stats.total, 2);
    assert.equal(histRes.body.stats.late, 1);
    assert.equal(histRes.body.stats.absent, 1);
    assert.equal(histRes.body.stats.percentage, 50);

    // Student 2 cannot view Student 1's history
    const crossAccess = await request(app)
      .get(`/api/attendance/student/${student1Id}`)
      .set('Authorization', `Bearer ${student2Token}`);
    assert.equal(crossAccess.status, 403);
  });

  it('serves dashboard analytics, CSV reports, and invalidates JWT on logout', async () => {
    const [adminDash, teacherDash, studentDash, csvRes] = await Promise.all([
      request(app).get('/api/dashboard/admin').set('Authorization', `Bearer ${adminToken}`),
      request(app).get('/api/dashboard/teacher').set('Authorization', `Bearer ${teacherToken}`),
      request(app).get('/api/dashboard/student').set('Authorization', `Bearer ${student1Token}`),
      request(app)
        .get('/api/attendance/reports?format=csv')
        .set('Authorization', `Bearer ${adminToken}`),
    ]);

    assert.equal(adminDash.status, 200);
    assert.equal(adminDash.body.stats.totalStudents, 2);
    assert.equal(teacherDash.status, 200);
    assert.equal(teacherDash.body.stats.assignedClasses, 1);
    assert.equal(studentDash.status, 200);
    assert.equal(studentDash.body.stats.percentage, 50);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.match(csvRes.text, /Roll Number,Student Name/);

    // Logout invalidates token
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${student1Token}`);
    assert.equal(logoutRes.status, 200);

    const afterLogout = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${student1Token}`);
    assert.equal(afterLogout.status, 401);
  });
});
