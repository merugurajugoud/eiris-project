import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import rejectionRoutes from './routes/rejection.js';
import profileRoutes from './routes/profile.js';
import questionnaireRoutes from './routes/questionnaire.js';
import candidateRoutes from './routes/candidates.js';
import { protect } from './middleware/auth.js';
import { analyzeCandidate } from './controllers/rejectionController.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Allow any localhost port (3000, 3001, 3002, etc.) so Vite port changes don't break CORS
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || /^http:\/\/localhost(:\d+)?$/.test(origin)) return cb(null, true);
    cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json());

// Routes
app.get('/health', (req, res) => {
  console.log('[SERVER] Health check');
  res.json({ status: 'ok', timestamp: new Date() });
});
app.use('/api/auth', authRoutes);
app.use('/api/rejection', rejectionRoutes);
app.post('/api/analyze', protect, analyzeCandidate);
app.use('/api/profile', profileRoutes);
app.use('/api/questionnaire', questionnaireRoutes);
app.use('/api/candidates', candidateRoutes);

console.log('[SERVER] Routes registered: /api/auth, /api/rejection, /api/analyze, /api/profile');

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Internal server error' });
});

connectDB().then(() => {
  app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
});
