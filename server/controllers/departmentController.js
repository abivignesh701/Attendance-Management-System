import { generateId, getStore } from '../repositories/memoryStore.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getDepartments = asyncHandler(async (req, res) => {
  const store = getStore();
  const departments = [...store.departments].sort((a, b) => a.name.localeCompare(b.name));

  res.status(200).json({
    success: true,
    count: departments.length,
    departments,
  });
});

export const createDepartment = asyncHandler(async (req, res) => {
  const { name, code, headOfDepartment, description } = req.body;

  if (!name || !code) {
    throw new AppError('Department name and code are required.', 400);
  }

  const store = getStore();
  const normalizedCode = String(code).trim().toUpperCase();
  const normalizedName = String(name).trim();

  const duplicate = store.departments.find(
    (d) => d.code === normalizedCode || d.name.toLowerCase() === normalizedName.toLowerCase()
  );
  if (duplicate) {
    throw new AppError('A department with this name or code already exists.', 409);
  }

  const nowIso = new Date().toISOString();
  const department = {
    _id: generateId('dept'),
    name: normalizedName,
    code: normalizedCode,
    headOfDepartment: headOfDepartment ? String(headOfDepartment).trim() : '',
    description: description ? String(description).trim() : '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  store.departments.push(department);

  res.status(201).json({
    success: true,
    message: 'Department created successfully.',
    department,
  });
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, code, headOfDepartment, description } = req.body;
  const store = getStore();

  const department = store.departments.find((d) => d._id === id);
  if (!department) {
    throw new AppError('Department not found.', 404);
  }

  if (name !== undefined) department.name = String(name).trim();
  if (code !== undefined) department.code = String(code).trim().toUpperCase();
  if (headOfDepartment !== undefined) department.headOfDepartment = String(headOfDepartment).trim();
  if (description !== undefined) department.description = String(description).trim();
  department.updatedAt = new Date().toISOString();

  res.status(200).json({
    success: true,
    message: 'Department updated successfully.',
    department,
  });
});

export const deleteDepartment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const store = getStore();

  const idx = store.departments.findIndex((d) => d._id === id);
  if (idx === -1) {
    throw new AppError('Department not found.', 404);
  }

  const hasStudents = store.students.some((s) => s.department === id);
  const hasTeachers = store.teachers.some((t) => t.department === id);
  const hasClasses = store.classes.some((c) => c.department === id);

  if (hasStudents || hasTeachers || hasClasses) {
    throw new AppError(
      'Cannot delete department while teachers, classes, or students are still assigned to it.',
      400
    );
  }

  store.departments.splice(idx, 1);

  res.status(200).json({
    success: true,
    message: 'Department deleted successfully.',
  });
});
