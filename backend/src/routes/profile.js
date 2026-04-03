import { Router } from 'express';
import { getProfile, createProfile, updateProfile } from '../controllers/profileController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect); // all profile routes require auth

router.get('/', getProfile);
router.post('/', createProfile);
router.put('/', updateProfile);

export default router;
