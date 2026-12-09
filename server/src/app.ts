import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware';
import authRoutes from './routes/authRoutes';
import badgeRoutes from './routes/badgeRoutes';
import companionRoutes from './routes/companionRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import diaryRoutes from './routes/diaryRoutes';
import notesRoutes from './routes/notesRoutes';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    })
  );

  if (env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve local fallback uploaded diary images
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'UPLIFT API',
      status: 'healthy',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/badges', badgeRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/diary', diaryRoutes);
  app.use('/api/notes', notesRoutes);
  app.use('/api/companion', companionRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
