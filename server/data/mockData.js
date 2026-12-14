/**
 * Realistic Indian college mock dataset for the Attendance Management System.
 * Used to initialize the in-memory store (backend) and can be reset on demand.
 *
 * Counts:
 * - 3 Departments (CSE, ECE, IT)
 * - 5 Teachers
 * - 6 Classes
 * - 30 Students (5 per class)
 * - 32 weekdays of attendance records (960 records)
 */

const buildLocalDateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const createInitialDataset = () => {
  const nowIso = new Date().toISOString();

  const departments = [
    {
      _id: 'dept_cse',
      name: 'Computer Science & Engineering',
      code: 'CSE',
      headOfDepartment: 'Dr. Kavitha Raman',
      description: 'Core computing, algorithms, AI systems, and software architecture.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'dept_ece',
      name: 'Electronics & Communication',
      code: 'ECE',
      headOfDepartment: 'Dr. Arvind Menon',
      description: 'Embedded systems, VLSI design, and digital signal processing.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'dept_it',
      name: 'Information Technology',
      code: 'IT',
      headOfDepartment: 'Prof. Meera Nair',
      description: 'Cloud infrastructure, web engineering, and enterprise data systems.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const users = [
    {
      _id: 'usr_admin',
      name: 'Dr. Vigneshwar Subramanian',
      email: 'admin@campus.edu',
      password: 'Admin@123',
      role: 'admin',
      isActive: true,
      tokenVersion: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    // 5 Teachers
    {
      _id: 'usr_tch_1',
      name: 'Prof. Ananya Sharma',
      email: 'teacher@campus.edu',
      password: 'Teacher@123',
      role: 'teacher',
      isActive: true,
      tokenVersion: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'usr_tch_2',
      name: 'Prof. Karthik Rajagopal',
      email: 'karthik.raj@campus.edu',
      password: 'Teacher@123',
      role: 'teacher',
      isActive: true,
      tokenVersion: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'usr_tch_3',
      name: 'Dr. Priya Venkataraman',
      email: 'priya.v@campus.edu',
      password: 'Teacher@123',
      role: 'teacher',
      isActive: true,
      tokenVersion: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'usr_tch_4',
      name: 'Prof. Siddharth Kulkarni',
      email: 'siddharth.k@campus.edu',
      password: 'Teacher@123',
      role: 'teacher',
      isActive: true,
      tokenVersion: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'usr_tch_5',
      name: 'Prof. Deepika Narayanan',
      email: 'deepika.n@campus.edu',
      password: 'Teacher@123',
      role: 'teacher',
      isActive: true,
      tokenVersion: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const teachers = [
    {
      _id: 'tch_1',
      user: 'usr_tch_1',
      employeeId: 'FAC-101',
      department: 'dept_cse',
      phone: '9876543210',
      specialization: 'Distributed Systems & Cloud Computing',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'tch_2',
      user: 'usr_tch_2',
      employeeId: 'FAC-102',
      department: 'dept_ece',
      phone: '9876543211',
      specialization: 'Digital Signal Processing & VLSI',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'tch_3',
      user: 'usr_tch_3',
      employeeId: 'FAC-103',
      department: 'dept_cse',
      phone: '9876543212',
      specialization: 'Machine Learning & Data Mining',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'tch_4',
      user: 'usr_tch_4',
      employeeId: 'FAC-104',
      department: 'dept_it',
      phone: '9876543213',
      specialization: 'Full-Stack Web & Network Security',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'tch_5',
      user: 'usr_tch_5',
      employeeId: 'FAC-105',
      department: 'dept_ece',
      phone: '9876543214',
      specialization: 'Embedded Systems & IoT',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const classes = [
    {
      _id: 'cls_cse5a',
      name: 'CSE Semester 5 - Section A',
      code: 'CSE5A',
      department: 'dept_cse',
      teacher: 'tch_1',
      semester: 5,
      academicYear: '2026-2027',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'cls_cse3b',
      name: 'CSE Semester 3 - Section B',
      code: 'CSE3B',
      department: 'dept_cse',
      teacher: 'tch_3',
      semester: 3,
      academicYear: '2026-2027',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'cls_ece5a',
      name: 'ECE Semester 5 - Section A',
      code: 'ECE5A',
      department: 'dept_ece',
      teacher: 'tch_2',
      semester: 5,
      academicYear: '2026-2027',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'cls_ece3b',
      name: 'ECE Semester 3 - Section B',
      code: 'ECE3B',
      department: 'dept_ece',
      teacher: 'tch_5',
      semester: 3,
      academicYear: '2026-2027',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'cls_it5a',
      name: 'IT Semester 5 - Section A',
      code: 'IT5A',
      department: 'dept_it',
      teacher: 'tch_4',
      semester: 5,
      academicYear: '2026-2027',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      _id: 'cls_it3b',
      name: 'IT Semester 3 - Section B',
      code: 'IT3B',
      department: 'dept_it',
      teacher: 'tch_1',
      semester: 3,
      academicYear: '2026-2027',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const studentSeeds = [
    // CSE5A (5 students) - includes demo student@campus.edu
    { name: 'Aarav Patel', email: 'student@campus.edu', rollNumber: '24CSE101', department: 'dept_cse', classId: 'cls_cse5a', semester: 5, phone: '9845011001' },
    { name: 'Diya Krishnan', email: 'diya.k@campus.edu', rollNumber: '24CSE102', department: 'dept_cse', classId: 'cls_cse5a', semester: 5, phone: '9845011002' },
    { name: 'Rohan Verma', email: 'rohan.v@campus.edu', rollNumber: '24CSE103', department: 'dept_cse', classId: 'cls_cse5a', semester: 5, phone: '9845011003' },
    { name: 'Meenakshi Sundaram', email: 'meenakshi.s@campus.edu', rollNumber: '24CSE104', department: 'dept_cse', classId: 'cls_cse5a', semester: 5, phone: '9845011004' },
    { name: 'Aditya Deshmukh', email: 'aditya.d@campus.edu', rollNumber: '24CSE105', department: 'dept_cse', classId: 'cls_cse5a', semester: 5, phone: '9845011005' },

    // CSE3B (5 students)
    { name: 'Sneha Iyer', email: 'sneha.i@campus.edu', rollNumber: '25CSE201', department: 'dept_cse', classId: 'cls_cse3b', semester: 3, phone: '9845012001' },
    { name: 'Vikramaditya Das', email: 'vikram.d@campus.edu', rollNumber: '25CSE202', department: 'dept_cse', classId: 'cls_cse3b', semester: 3, phone: '9845012002' },
    { name: 'Ishita Chatterjee', email: 'ishita.c@campus.edu', rollNumber: '25CSE203', department: 'dept_cse', classId: 'cls_cse3b', semester: 3, phone: '9845012003' },
    { name: 'Harshvardhan Reddy', email: 'harsh.r@campus.edu', rollNumber: '25CSE204', department: 'dept_cse', classId: 'cls_cse3b', semester: 3, phone: '9845012004' },
    { name: 'Kavya Nambiar', email: 'kavya.n@campus.edu', rollNumber: '25CSE205', department: 'dept_cse', classId: 'cls_cse3b', semester: 3, phone: '9845012005' },

    // ECE5A (5 students)
    { name: 'Neha Kulkarni', email: 'neha.k@campus.edu', rollNumber: '24ECE101', department: 'dept_ece', classId: 'cls_ece5a', semester: 5, phone: '9845013001' },
    { name: 'Arjun Malhotra', email: 'arjun.m@campus.edu', rollNumber: '24ECE102', department: 'dept_ece', classId: 'cls_ece5a', semester: 5, phone: '9845013002' },
    { name: 'Pooja Balasubramanian', email: 'pooja.b@campus.edu', rollNumber: '24ECE103', department: 'dept_ece', classId: 'cls_ece5a', semester: 5, phone: '9845013003' },
    { name: 'Surya Prakash', email: 'surya.p@campus.edu', rollNumber: '24ECE104', department: 'dept_ece', classId: 'cls_ece5a', semester: 5, phone: '9845013004' },
    { name: 'Tanvi Joshi', email: 'tanvi.j@campus.edu', rollNumber: '24ECE105', department: 'dept_ece', classId: 'cls_ece5a', semester: 5, phone: '9845013005' },

    // ECE3B (5 students)
    { name: 'Rishabh Tiwari', email: 'rishabh.t@campus.edu', rollNumber: '25ECE201', department: 'dept_ece', classId: 'cls_ece3b', semester: 3, phone: '9845014001' },
    { name: 'Anjali Menon', email: 'anjali.m@campus.edu', rollNumber: '25ECE202', department: 'dept_ece', classId: 'cls_ece3b', semester: 3, phone: '9845014002' },
    { name: 'Karanveer Singh', email: 'karan.s@campus.edu', rollNumber: '25ECE203', department: 'dept_ece', classId: 'cls_ece3b', semester: 3, phone: '9845014003' },
    { name: 'Shruti Hegde', email: 'shruti.h@campus.edu', rollNumber: '25ECE204', department: 'dept_ece', classId: 'cls_ece3b', semester: 3, phone: '9845014004' },
    { name: 'Nikhil Gowda', email: 'nikhil.g@campus.edu', rollNumber: '25ECE205', department: 'dept_ece', classId: 'cls_ece3b', semester: 3, phone: '9845014005' },

    // IT5A (5 students)
    { name: 'Pranav Joshi', email: 'pranav.j@campus.edu', rollNumber: '24IT101', department: 'dept_it', classId: 'cls_it5a', semester: 5, phone: '9845015001' },
    { name: 'Swathi Ranganathan', email: 'swathi.r@campus.edu', rollNumber: '24IT102', department: 'dept_it', classId: 'cls_it5a', semester: 5, phone: '9845015002' },
    { name: 'Devansh Agarwal', email: 'devansh.a@campus.edu', rollNumber: '24IT103', department: 'dept_it', classId: 'cls_it5a', semester: 5, phone: '9845015003' },
    { name: 'Lakshmi Narasimhan', email: 'lakshmi.n@campus.edu', rollNumber: '24IT104', department: 'dept_it', classId: 'cls_it5a', semester: 5, phone: '9845015004' },
    { name: 'Manish Tiwari', email: 'manish.t@campus.edu', rollNumber: '24IT105', department: 'dept_it', classId: 'cls_it5a', semester: 5, phone: '9845015005' },

    // IT3B (5 students)
    { name: 'Nandini Rajendran', email: 'nandini.r@campus.edu', rollNumber: '25IT201', department: 'dept_it', classId: 'cls_it3b', semester: 3, phone: '9845016001' },
    { name: 'Siddharth Rao', email: 'siddharth.r@campus.edu', rollNumber: '25IT202', department: 'dept_it', classId: 'cls_it3b', semester: 3, phone: '9845016002' },
    { name: 'Bhavna Saxena', email: 'bhavna.s@campus.edu', rollNumber: '25IT203', department: 'dept_it', classId: 'cls_it3b', semester: 3, phone: '9845016003' },
    { name: 'Varun Krishnan', email: 'varun.k@campus.edu', rollNumber: '25IT204', department: 'dept_it', classId: 'cls_it3b', semester: 3, phone: '9845016004' },
    { name: 'Aishwarya Pillai', email: 'aishwarya.p@campus.edu', rollNumber: '25IT205', department: 'dept_it', classId: 'cls_it3b', semester: 3, phone: '9845016005' },
  ];

  const students = [];
  studentSeeds.forEach((seed, idx) => {
    const userId = `usr_stu_${idx + 1}`;
    const studentId = `stu_${idx + 1}`;
    users.push({
      _id: userId,
      name: seed.name,
      email: seed.email,
      password: 'Student@123',
      role: 'student',
      isActive: true,
      tokenVersion: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    students.push({
      _id: studentId,
      user: userId,
      rollNumber: seed.rollNumber,
      department: seed.department,
      classId: seed.classId,
      semester: seed.semester,
      phone: seed.phone,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  });

  // Generate 32 weekdays of attendance records ending today (or most recent weekday)
  const attendance = [];
  const today = new Date();
  const dateKeys = [];
  let offset = 0;

  while (dateKeys.length < 32) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      dateKeys.push(buildLocalDateKey(d));
    }
    offset += 1;
  }

  const teacherByClass = new Map();
  for (const cls of classes) {
    const tch = teachers.find((t) => t._id === cls.teacher);
    teacherByClass.set(cls._id, tch ? tch.user : 'usr_admin');
  }

  let attCounter = 1;
  dateKeys.forEach((dateKey, dayIdx) => {
    students.forEach((stu, stuIdx) => {
      // Deterministic realistic distribution:
      // Some students have ~90% attendance, a few have ~68-72% (low attendance alerts), most ~80-88%
      const hash = (dayIdx * 31 + stuIdx * 17 + (stuIdx % 5) * 7) % 20;
      let status = 'Present';
      let remarks = '';

      if (stuIdx % 7 === 2) {
        // Low-attendance student profile (~70% attended)
        if (hash < 6) {
          status = 'Absent';
          remarks = hash === 0 ? 'Medical leave' : 'Unexcused absence';
        } else if (hash === 6 || hash === 7) {
          status = 'Late';
          remarks = 'Arrived 10 mins late';
        }
      } else {
        // Regular student profile (~85-90% attended)
        if (hash < 2) {
          status = 'Absent';
          remarks = hash === 0 ? 'Family event' : 'Absent';
        } else if (hash === 2 || hash === 3) {
          status = 'Late';
          remarks = 'Arrived after roll call';
        }
      }

      attendance.push({
        _id: `att_${attCounter++}`,
        student: stu._id,
        classId: stu.classId,
        department: stu.department,
        date: `${dateKey}T00:00:00.000Z`,
        dateKey,
        status,
        remarks,
        markedBy: teacherByClass.get(stu.classId) || 'usr_admin',
        createdAt: `${dateKey}T09:15:00.000Z`,
        updatedAt: `${dateKey}T09:15:00.000Z`,
      });
    });
  });

  return {
    departments,
    users,
    teachers,
    classes,
    students,
    attendance,
  };
};
