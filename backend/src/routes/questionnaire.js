import { Router } from 'express';
import { getQuestions, submitQuestionnaire } from '../controllers/questionnaireController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/questions', protect, getQuestions);
router.post('/submit', protect, submitQuestionnaire);

export default router;
