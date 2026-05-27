import { Router } from 'express';
import { RowDataPacket } from 'mysql2';
import { query } from '../db/pool';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get(
  '/skill-levels',
  asyncHandler(async (_req, res) => {
    const rows = await query<RowDataPacket[]>(
      `SELECT skill_level_id, level_name, level_description, min_score, max_score
         FROM skill_levels ORDER BY min_score`,
    );
    res.json({ skillLevels: rows });
  }),
);

router.get(
  '/genres',
  asyncHandler(async (_req, res) => {
    const rows = await query<RowDataPacket[]>(
      `SELECT genre_id, genre_name, genre_description FROM genres ORDER BY genre_name`,
    );
    res.json({ genres: rows });
  }),
);

export default router;
