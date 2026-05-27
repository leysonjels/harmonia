import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { RowDataPacket } from 'mysql2';
import { query, execute } from '../db/pool';
import { authRequired } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { notFound, forbidden, unauthorized } from '../utils/httpError';

const router = Router();

router.get(
  '/mine',
  authRequired,
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const rows = await query<RowDataPacket[]>(
      `SELECT * FROM user_goals WHERE user_id = ? ORDER BY created_date DESC`,
      [req.user.sub],
    );
    res.json({ goals: rows });
  }),
);

router.post(
  '/',
  authRequired,
  validateBody(
    z.object({
      goalDescription: z.string().min(2).max(255),
      targetDate: z.string().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const b = req.body as { goalDescription: string; targetDate?: string };
    const id = uuid();
    await execute(
      `INSERT INTO user_goals (goal_id, user_id, goal_description, target_date, status) VALUES (?,?,?,?,?)`,
      [id, req.user.sub, b.goalDescription, b.targetDate ?? null, 'active'],
    );
    res.status(201).json({ goalId: id });
  }),
);

router.patch(
  '/:id',
  authRequired,
  validateBody(
    z.object({
      currentProgress: z.number().min(0).max(100).optional(),
      status: z.enum(['active', 'completed', 'abandoned']).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const b = req.body as { currentProgress?: number; status?: string };
    const rows = await query<RowDataPacket[]>(
      `SELECT user_id FROM user_goals WHERE goal_id = ? LIMIT 1`,
      [req.params.id],
    );
    if (rows.length === 0) throw notFound('Goal not found');
    if (rows[0].user_id !== req.user.sub) throw forbidden();
    const fields: string[] = [];
    const params: unknown[] = [];
    if (b.currentProgress !== undefined) {
      fields.push('current_progress = ?');
      params.push(b.currentProgress);
    }
    if (b.status !== undefined) {
      fields.push('status = ?');
      params.push(b.status);
      if (b.status === 'completed') fields.push('completed_date = NOW()');
    }
    if (fields.length === 0) {
      res.json({ message: 'No changes' });
      return;
    }
    params.push(req.params.id);
    await execute(`UPDATE user_goals SET ${fields.join(', ')} WHERE goal_id = ?`, params);
    res.json({ message: 'Goal updated' });
  }),
);

export default router;
