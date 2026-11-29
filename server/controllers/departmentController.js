import Department from '../models/Department.js';
import ClassModel from '../models/Class.js';
import Teacher from '../models/Teacher.js';
import Student from '../models/Student.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getDepartments = asyncHandler(async (req, res) => {
  const departments = await Department.find().sort({ name: 1 });

  const enriched = await Promise.all(
    departments.map(async (dept) => {
      const [studentCount, teacherCount, classCount] = await Promise.all([
        Student.countDocuments({ department: dept._id }),
        Teacher.countDocuments({ department: dept._id }),
        ClassModel.countDocuments({ department: dept._id }),
      ]);
      return {
        ...dept.toObject(),
        studentCount,
        teacherCount,
        classCount,
      };
    })
  );

  res.status(200).json({
    success: true,
    count: enriched.length,
    departments: enriched,
  });
});

export const createDepartment = asyncHandler(async (req, res) => {
  const { name, code, headOfDepartment, description } = req.body;
  if (!name || !code) {
    throw new AppError('Department name and code are required.', 400);
  }

  const department = await Department.create({
    name: String(name).trim(),
    code: String(code).trim().toUpperCase(),
    headOfDepartment: headOfDepartment ? String(headOfDepartment).trim() : '',
    description: description ? String(description).trim() : '',
  });

  res.status(201).json({
    success: true,
    message: 'Department created successfully.',
    department,
  });
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, code, headOfDepartment, description } = req.body;

  const department = await Department.findById(id);
  if (!department) {
    throw new AppError('Department not found.', 404);
  }

  if (name !== undefined) department.name = String(name).trim();
  if (code !== undefined) department.code = String(code).trim().toUpperCase();
  if (headOfDepartment !== undefined) department.headOfDepartment = String(headOfDepartment).trim();
  if (description !== undefined) department.description = String(description).trim();

  await department.save();

  res.status(200).json({
    success: true,
    message: 'Department updated successfully.',
    department,
  });
});

export const deleteDepartment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const department = await Department.findById(id);
  if (!department) {
    throw new AppError('Department not found.', 404);
  }

  const [hasStudents, hasTeachers, hasClasses] = await Promise.all([
    Student.exists({ department: id }),
    Teacher.exists({ department: id }),
    ClassModel.exists({ department: id }),
  ]);

  if (hasStudents || hasTeachers || hasClasses) {
    throw new AppError(
      'Cannot delete department while students, teachers, or classes are assigned to it.',
      400
    );
  }

  await Department.deleteOne({ _id: id });

  res.status(200).json({
    success: true,
    message: 'Department deleted successfully.',
  });
});
