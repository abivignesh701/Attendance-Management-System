import express from 'express';
import {
  assignStudentsToClass,
  createClass,
  deleteClass,
  getClasses,
  updateClass,
} from '../controllers/classController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/', getClasses);
router.post('/', authorize('admin'), createClass);
router.put('/:id', authorize('admin'), updateClass);
router.delete('/:id', authorize('admin'), deleteClass);
router.put('/:id/assign-students', authorize('admin'), assignStudentsToClass);

export default router;
