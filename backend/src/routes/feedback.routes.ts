import { Router } from 'express';
import { RowDataPacket } from 'mysql2';
import { query, execute } from '../db/pool';
import { authRequired } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { notFound, unauthorized, forbidden } from '../utils/httpError';

const router = Router();

router.get(
  '/mine',
  authRequired,
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const rows = await query<RowDataPacket[]>(
      `SELECT f.*, e.exercise_name
         FROM feedback f
         LEFT JOIN practice_sessions s ON s.session_id = f.session_id
         LEFT JOIN exercises e ON e.exercise_id = s.exercise_id
        WHERE f.user_id = ?
        ORDER BY f.feedback_date DESC
        LIMIT 100`,
      [req.user.sub],
    );
    res.json({ feedback: rows });
  }),
);

router.post(
  '/:id/read',
  authRequired,
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const rows = await query<RowDataPacket[]>(
      `SELECT user_id FROM feedback WHERE feedback_id = ? LIMIT 1`,
      [req.params.id],
    );
    if (rows.length === 0) throw notFound('Feedback not found');
    if (rows[0].user_id !== req.user.sub) throw forbidden();
    await execute(`UPDATE feedback SET is_read = 1 WHERE feedback_id = ?`, [req.params.id]);
    res.json({ message: 'Marked as read' });
  }),
);

export default router;
