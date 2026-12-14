import { createInitialDataset } from '../data/mockData.js';

let store = createInitialDataset();
let idCounter = 10000;

export const generateId = (prefix = 'id') => {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}`;
};

export const getStore = () => store;

export const resetStore = () => {
  store = createInitialDataset();
  return store;
};

export const sanitizeUser = (user) => {
  if (!user) return null;
  const { password, ...rest } = user;
  return rest;
};

export const populateTeacher = (teacher) => {
  if (!teacher) return null;
  const user = store.users.find((u) => u._id === teacher.user);
  const department = store.departments.find((d) => d._id === teacher.department);
  return {
    ...teacher,
    user: user ? sanitizeUser(user) : null,
    department: department ? { _id: department._id, name: department.name, code: department.code } : null,
  };
};

export const populateClass = (cls) => {
  if (!cls) return null;
  const department = store.departments.find((d) => d._id === cls.department);
  const teacher = store.teachers.find((t) => t._id === cls.teacher);
  const teacherUser = teacher ? store.users.find((u) => u._id === teacher.user) : null;
  return {
    ...cls,
    department: department ? { _id: department._id, name: department.name, code: department.code } : null,
    teacher: teacher
      ? {
          _id: teacher._id,
          employeeId: teacher.employeeId,
          user: teacherUser ? { _id: teacherUser._id, name: teacherUser.name, email: teacherUser.email } : null,
        }
      : null,
  };
};

export const populateStudent = (student) => {
  if (!student) return null;
  const user = store.users.find((u) => u._id === student.user);
  const department = store.departments.find((d) => d._id === student.department);
  const cls = store.classes.find((c) => c._id === student.classId);
  return {
    ...student,
    user: user ? sanitizeUser(user) : null,
    department: department ? { _id: department._id, name: department.name, code: department.code } : null,
    classId: cls ? { _id: cls._id, name: cls.name, code: cls.code, semester: cls.semester } : null,
  };
};

export const populateAttendance = (record) => {
  if (!record) return null;
  const student = store.students.find((s) => s._id === record.student);
  const studentUser = student ? store.users.find((u) => u._id === student.user) : null;
  const cls = store.classes.find((c) => c._id === record.classId);
  const department = store.departments.find((d) => d._id === record.department);
  const markedBy = store.users.find((u) => u._id === record.markedBy);

  return {
    ...record,
    student: student
      ? {
          _id: student._id,
          rollNumber: student.rollNumber,
          user: studentUser ? { _id: studentUser._id, name: studentUser.name, email: studentUser.email } : null,
        }
      : null,
    classId: cls ? { _id: cls._id, name: cls.name, code: cls.code, semester: cls.semester } : null,
    department: department ? { _id: department._id, name: department.name, code: department.code } : null,
    markedBy: markedBy ? { _id: markedBy._id, name: markedBy.name, role: markedBy.role } : null,
  };
};
