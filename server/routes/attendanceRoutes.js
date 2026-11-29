import express from 'express';
import {
  getAttendance,
  getAttendanceReport,
  getStudentAttendanceHistory,
  markAttendance,
  updateAttendance,
} from '../controllers/attendanceController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/', getAttendance);
router.get('/reports', getAttendanceReport);
router.get('/student/:studentId', getStudentAttendanceHistory);
router.post('/', authorize('admin', 'teacher'), markAttendance);
router.put('/:id', authorize('admin', 'teacher'), updateAttendance);

export default router;
