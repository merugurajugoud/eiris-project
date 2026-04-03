import { Router } from 'express';
import { register, login, getMe } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Support both /register and /signup as the same endpoint
router.post('/register', register);
router.post('/signup', register);
router.post('/login', login);
router.get('/me', protect, getMe);

export default router;
