import { Router } from 'express';
import { RowDataPacket } from 'mysql2';
import { query, healthcheck } from '../db/pool';
import { authRequired, requireRole } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get(
  '/stats',
  authRequired,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await query<RowDataPacket[]>(
      `SELECT
         (SELECT COUNT(*) FROM users) AS total_users,
         (SELECT COUNT(*) FROM users WHERE role='student') AS total_students,
         (SELECT COUNT(*) FROM users WHERE role='instructor') AS total_instructors,
         (SELECT COUNT(*) FROM users WHERE role='instructor' AND account_status='pending') AS pending_instructors,
         (SELECT COUNT(*) FROM users WHERE account_status='active') AS active_users,
         (SELECT COUNT(*) FROM users WHERE account_status='suspended') AS suspended_users,
         (SELECT COUNT(*) FROM exercises WHERE is_active=1) AS active_exercises,
         (SELECT COUNT(*) FROM practice_sessions) AS total_sessions,
         (SELECT COUNT(*) FROM practice_sessions WHERE completion_status='completed') AS completed_sessions`,
    );
    res.json({ stats: rows[0], dbHealthy: await healthcheck() });
  }),
);

export default router;
