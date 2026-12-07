import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { connectDatabase } from './config/db.js';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import diseaseRoutes from './routes/diseases.js';
import communityRoutes from './routes/community.js';
import questionRoutes from './routes/questions.js';
import productRoutes from './routes/products.js';
import weatherRoutes from './routes/weather.js';
import detectionRoutes from './routes/detection.js';

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(helmet());
app.use(cors({
  origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((item) => item.trim()),
  credentials: false
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'AgTech API' });
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again later.' }
});
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/diseases', diseaseRoutes);
app.use('/api/posts', communityRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/products', productRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/detect', detectionRoutes);

app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` }));

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.status === 400) return res.status(400).json({ message: error.message });
  if (error.name === 'MulterError') {
    return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({
      message: error.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller.' : error.message
    });
  }
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: error.message });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource ID.' });
  }
  if (error.message?.includes('Cloudinary')) {
    return res.status(503).json({ message: error.message });
  }
  res.status(500).json({
    message: process.env.NODE_ENV === 'production' ? 'An unexpected server error occurred.' : (error.message || 'Internal server error.')
  });
});

await connectDatabase();
app.listen(PORT, () => console.log(`AgTech API running at http://localhost:${PORT}`));
