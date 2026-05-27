import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { RowDataPacket } from 'mysql2';
import { query, execute } from '../db/pool';
import { authRequired, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { notFound, unauthorized } from '../utils/httpError';

const router = Router();

/**
 * Compute consecutive-day streak ending today or yesterday.
 * `practiceDates` must be deduplicated dates in DESC order.
 * Streak is preserved if today OR yesterday has practice (today not yet practiced is OK).
 */
function computeStreak(practiceDates: Date[], now: Date): number {
  if (practiceDates.length === 0) return 0;
  const toDay = (d: Date): number => {
    const dd = new Date(d);
    dd.setHours(0, 0, 0, 0);
    return Math.floor(dd.getTime() / 86_400_000);
  };
  const today = toDay(now);
  const days = practiceDates.map(toDay);
  const newest = days[0];
  if (today - newest > 1) return 0;
  let streak = 1;
  for (let i = 1; i < days.length; i++) {
    if (days[i - 1] - days[i] === 1) streak += 1;
    else break;
  }
  return streak;
}

router.get(
  '/summary',
  authRequired,
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const userId = (req.query.userId as string) || req.user.sub;
    if (userId !== req.user.sub && req.user.role === 'student') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const [recent] = await Promise.all([
      query<RowDataPacket[]>(
        `SELECT tracking_date, skill_category, current_score, previous_score, improvement_percentage
           FROM progress_tracking
          WHERE user_id = ?
          ORDER BY tracking_date DESC
          LIMIT 30`,
        [userId],
      ),
    ]);

    const totals = await query<RowDataPacket[]>(
      `SELECT
         COUNT(*)              AS total_sessions,
         COALESCE(AVG(overall_score), 0) AS avg_score,
         COALESCE(SUM(duration_seconds), 0) AS total_seconds
       FROM practice_sessions
      WHERE user_id = ? AND completion_status = 'completed'`,
      [userId],
    );

    const streakRows = await query<RowDataPacket[]>(
      `SELECT DATE(start_time) AS d
         FROM practice_sessions
        WHERE user_id = ? AND completion_status = 'completed'
        GROUP BY DATE(start_time)
        ORDER BY d DESC
        LIMIT 60`,
      [userId],
    );

    let streakDays = computeStreak(
      streakRows.map((r) => new Date(r.d as string)),
      new Date(),
    );

    const milestones = await query<RowDataPacket[]>(
      `SELECT progress_milestone_id, milestone_type, milestone_data, achieved_datetime
         FROM progress_milestones
        WHERE user_id = ?
        ORDER BY achieved_datetime DESC
        LIMIT 20`,
      [userId],
    );

    res.json({
      totals: totals[0] ?? { total_sessions: 0, avg_score: 0, total_seconds: 0 },
      streakDays,
      recent,
      milestones,
    });
  }),
);

router.post(
  '/tracking',
  authRequired,
  validateBody(
    z.object({
      skillCategory: z.string().min(1).max(50),
      currentScore: z.number().min(0).max(100),
      previousScore: z.number().min(0).max(100).optional(),
      milestoneAchieved: z.boolean().optional(),
      notes: z.string().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const b = req.body as {
      skillCategory: string;
      currentScore: number;
      previousScore?: number;
      milestoneAchieved?: boolean;
      notes?: string;
    };
    const improvement =
      b.previousScore !== undefined && b.previousScore > 0
        ? ((b.currentScore - b.previousScore) / b.previousScore) * 100
        : null;
    const id = uuid();
    await execute(
      `INSERT INTO progress_tracking
         (progress_id, user_id, tracking_date, skill_category, current_score, previous_score, improvement_percentage, milestone_achieved, notes)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        id,
        req.user.sub,
        new Date(),
        b.skillCategory,
        b.currentScore,
        b.previousScore ?? null,
        improvement,
        b.milestoneAchieved ? 1 : 0,
        b.notes ?? null,
      ],
    );
    res.status(201).json({ progressId: id });
  }),
);

router.get(
  '/instructor/class-summary',
  authRequired,
  requireRole('instructor', 'admin'),
  asyncHandler(async (_req, res) => {
    const rows = await query<RowDataPacket[]>(
      `SELECT u.user_id, u.first_name, u.last_name, u.email,
              COUNT(s.session_id) AS sessions,
              COALESCE(AVG(s.overall_score), 0) AS avg_score,
              MAX(s.start_time) AS last_session
         FROM users u
         LEFT JOIN practice_sessions s
                ON s.user_id = u.user_id AND s.completion_status = 'completed'
        WHERE u.role = 'student' AND u.account_status = 'active'
        GROUP BY u.user_id, u.first_name, u.last_name, u.email
        ORDER BY avg_score DESC`,
    );
    const totals = await query<RowDataPacket[]>(
      `SELECT
         (SELECT COUNT(*) FROM users WHERE role='student' AND account_status='active') AS active_students,
         (SELECT COUNT(*) FROM practice_sessions WHERE completion_status='completed') AS completed_sessions,
         (SELECT COALESCE(AVG(overall_score),0) FROM practice_sessions WHERE completion_status='completed') AS overall_avg`,
    );
    res.json({ totals: totals[0], roster: rows });
  }),
);

export default router;
