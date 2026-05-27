import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env, isProd } from './config/env';

import authRoutes from './routes/auth.routes';
import usersRoutes from './routes/users.routes';
import exercisesRoutes from './routes/exercises.routes';
import sessionsRoutes from './routes/sessions.routes';
import feedbackRoutes from './routes/feedback.routes';
import progressRoutes from './routes/progress.routes';
import notificationsRoutes from './routes/notifications.routes';
import goalsRoutes from './routes/goals.routes';
import assignmentsRoutes from './routes/assignments.routes';
import lookupsRoutes from './routes/lookups.routes';
import adminRoutes from './routes/admin.routes';

import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { healthcheck } from './db/pool';

export function buildApp(): Application {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (env.cors.origins.includes('*') || env.cors.origins.includes(origin)) {
          return cb(null, true);
        }
        return cb(new Error(`Origin not allowed by CORS: ${origin}`));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  if (!isProd) app.use(morgan('dev'));

  app.use(
    '/api/auth',
    rateLimit({ windowMs: 60_000, max: 30, standardHeaders: true, legacyHeaders: false }),
  );

  app.get('/api/health', async (_req: Request, res: Response) => {
    const dbOk = await healthcheck();
    res.json({ status: 'ok', db: dbOk ? 'up' : 'down', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/exercises', exercisesRoutes);
  app.use('/api/sessions', sessionsRoutes);
  app.use('/api/feedback', feedbackRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/goals', goalsRoutes);
  app.use('/api/assignments', assignmentsRoutes);
  app.use('/api/lookups', lookupsRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
