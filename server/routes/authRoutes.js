import express from 'express';
import { getMe, login, logout, register } from '../controllers/authController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/login', login);
router.post('/register', protect, authorize('admin'), register);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

export default router;
