import { Router } from 'express';
import { analyzeCandidate } from '../controllers/rejectionController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// POST /api/rejection/analyze  (existing)
router.post('/analyze', protect, analyzeCandidate);

export default router;
