import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import Candidate from '../models/Candidate.js';

const router = Router();
router.use(protect);

// GET /api/candidates — list all submissions by this user
router.get('/', async (req, res) => {
  try {
    const candidates = await Candidate.find({ submittedBy: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .select('-__v');
    res.json({ candidates });
  } catch (err) {
    console.error('[Candidates] GET error:', err.message);
    res.status(500).json({ message: 'Failed to fetch history.' });
  }
});

export default router;
