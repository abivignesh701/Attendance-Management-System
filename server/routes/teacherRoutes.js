import express from 'express';
import {
  createTeacher,
  deleteTeacher,
  getTeachers,
  updateTeacher,
} from '../controllers/teacherController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/', authorize('admin', 'teacher'), getTeachers);
router.post('/', authorize('admin'), createTeacher);
router.put('/:id', authorize('admin'), updateTeacher);
router.delete('/:id', authorize('admin'), deleteTeacher);

export default router;
