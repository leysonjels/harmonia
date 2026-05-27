import { Router } from 'express';
import { RowDataPacket } from 'mysql2';
import { query, execute } from '../db/pool';
import { authRequired } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { unauthorized } from '../utils/httpError';

const router = Router();

router.get(
  '/',
  authRequired,
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const rows = await query<RowDataPacket[]>(
      `SELECT notification_id, notification_type, title, message, is_read, created_date, read_date
         FROM notifications WHERE user_id = ?
        ORDER BY created_date DESC LIMIT 100`,
      [req.user.sub],
    );
    res.json({ notifications: rows });
  }),
);

router.post(
  '/:id/read',
  authRequired,
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    await execute(
      `UPDATE notifications SET is_read = 1, read_date = NOW()
        WHERE notification_id = ? AND user_id = ?`,
      [req.params.id, req.user.sub],
    );
    res.json({ message: 'Read' });
  }),
);

router.post(
  '/read-all',
  authRequired,
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    await execute(
      `UPDATE notifications SET is_read = 1, read_date = NOW()
        WHERE user_id = ? AND is_read = 0`,
      [req.user.sub],
    );
    res.json({ message: 'All read' });
  }),
);

export default router;
