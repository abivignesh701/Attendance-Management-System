import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../app.js';
import { resetStore } from '../repositories/memoryStore.js';

let adminToken;
let teacherToken;
let studentToken;

let deptId;
let teacherId;
let class1Id;
let student1Id;
let attendanceId;

describe('Attendance Management System API (In-Memory Mock Store)', () => {
  before(() => {
    resetStore();
  });

  it('authenticates demo admin, teacher, and student and protects private routes', async () => {
    const unauth = await request(app).get('/api/dashboard/admin');
    assert.equal(unauth.status, 401);

    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@campus.edu', password: 'wrong' });
    assert.equal(badLogin.status, 401);

    const adminRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@campus.edu', password: 'Admin@123' });
    assert.equal(adminRes.status, 200);
    assert.ok(adminRes.body.token);
    assert.equal(adminRes.body.user.role, 'admin');
    adminToken = adminRes.body.token;

    const teacherRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'teacher@campus.edu', password: 'Teacher@123' });
    assert.equal(teacherRes.status, 200);
    assert.equal(teacherRes.body.user.role, 'teacher');
    teacherToken = teacherRes.body.token;

    const studentRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'student@campus.edu', password: 'Student@123' });
    assert.equal(studentRes.status, 200);
    assert.equal(studentRes.body.user.role, 'student');
    studentToken = studentRes.body.token;
  });

  it('returns seeded mock statistics for admin, teacher, and student dashboards', async () => {
    const adminDash = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminDash.status, 200);
    assert.equal(adminDash.body.stats.totalDepartments, 3);
    assert.equal(adminDash.body.stats.totalTeachers, 5);
    assert.equal(adminDash.body.stats.totalClasses, 6);
    assert.equal(adminDash.body.stats.totalStudents, 30);
    assert.ok(adminDash.body.stats.totalRecords >= 900);

    const teacherDash = await request(app)
      .get('/api/dashboard/teacher')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(teacherDash.status, 200);
    assert.ok(teacherDash.body.stats.assignedClasses >= 1);

    const studentDash = await request(app)
      .get('/api/dashboard/student')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(studentDash.status, 200);
    assert.ok(studentDash.body.stats.total >= 30);
  });

  it('supports department, teacher, class, and student CRUD flows', async () => {
    const deptRes = await request(app)
      .post('/api/departments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Mechanical Engineering', code: 'MECH', headOfDepartment: 'Dr. Rao' });
    assert.equal(deptRes.status, 201);
    deptId = deptRes.body.department._id;

    const teacherRes = await request(app)
      .post('/api/teachers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Prof. Maya Krishnan',
        email: 'maya.test@campus.edu',
        password: 'Password@123',
        employeeId: 'FAC-999',
        departmentId: deptId,
        specialization: 'Thermodynamics',
      });
    assert.equal(teacherRes.status, 201);
    teacherId = teacherRes.body.teacher._id;

    const class1Res = await request(app)
      .post('/api/classes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'MECH Semester 5 - Section A', code: 'MECH5A', departmentId: deptId, teacherId, semester: 5 });
    assert.equal(class1Res.status, 201);
    class1Id = class1Res.body.classItem._id;

    const s1Res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Student',
        email: 'test.stu@campus.edu',
        password: 'Password@123',
        rollNumber: '24MECH999',
        departmentId: deptId,
        classId: class1Id,
      });
    assert.equal(s1Res.status, 201);
    student1Id = s1Res.body.student._id;
  });

  it('prevents duplicate attendance, allows authorized updates, and enforces role access', async () => {
    const markRes = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        classId: class1Id,
        date: '2026-12-10',
        records: [{ studentId: student1Id, status: 'Present', remarks: 'On time' }],
      });
    assert.equal(markRes.status, 201);
    attendanceId = markRes.body.records[0]._id;

    const dupRes = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        classId: class1Id,
        date: '2026-12-10',
        records: [{ studentId: student1Id, status: 'Absent' }],
      });
    assert.equal(dupRes.status, 409);

    const updateRes = await request(app)
      .put(`/api/attendance/${attendanceId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Late', remarks: 'Updated after check' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.record.status, 'Late');

    // Teacher cannot access unassigned class
    const forbiddenTeacher = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        classId: class1Id,
        date: '2026-12-11',
        records: [{ studentId: student1Id, status: 'Present' }],
      });
    assert.equal(forbiddenTeacher.status, 403);

    // Student cannot access admin dashboard or other student's history
    const forbiddenStudentDash = await request(app)
      .get('/api/dashboard/admin')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(forbiddenStudentDash.status, 403);

    const forbiddenOtherHistory = await request(app)
      .get(`/api/attendance/student/${student1Id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(forbiddenOtherHistory.status, 403);
  });

  it('exports CSV reports and invalidates tokens on logout', async () => {
    const csvRes = await request(app)
      .get('/api/attendance/reports?format=csv')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.text, /Date,Roll Number,Student Name/);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(logoutRes.status, 200);

    const afterLogout = await request(app)
      .get('/api/dashboard/student')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(afterLogout.status, 401);
  });
});
