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

router.get(
  '/',
  authRequired,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const role = (req.query.role as string) || undefined;
    const status = (req.query.status as string) || undefined;
    const where: string[] = [];
    const params: unknown[] = [];
    if (role) {
      where.push('role = ?');
      params.push(role);
    }
    if (status) {
      where.push('account_status = ?');
      params.push(status);
    }
    const sql = `SELECT user_id, username, email, first_name, last_name, role, affiliation, account_status, subscription_type, registration_date
                   FROM users ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
                  ORDER BY registration_date DESC`;
    const rows = await query<RowDataPacket[]>(sql, params);
    res.json({ users: rows });
  }),
);

router.patch(
  '/me/profile',
  authRequired,
  validateBody(
    z.object({
      firstName: z.string().max(100).optional(),
      lastName: z.string().max(100).optional(),
      phoneNumber: z.string().max(20).optional(),
      profileImage: z.string().max(255).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const b = req.body as Record<string, string | undefined>;
    const fields: string[] = [];
    const params: unknown[] = [];
    if (b.firstName !== undefined) {
      fields.push('first_name = ?');
      params.push(b.firstName);
    }
    if (b.lastName !== undefined) {
      fields.push('last_name = ?');
      params.push(b.lastName);
    }
    if (b.phoneNumber !== undefined) {
      fields.push('phone_number = ?');
      params.push(b.phoneNumber);
    }
    if (b.profileImage !== undefined) {
      fields.push('profile_image = ?');
      params.push(b.profileImage);
    }
    if (fields.length === 0) {
      res.json({ message: 'No changes' });
      return;
    }
    params.push(req.user.sub);
    await execute(`UPDATE users SET ${fields.join(', ')} WHERE user_id = ?`, params);
    res.json({ message: 'Profile updated' });
  }),
);

router.patch(
  '/:userId/status',
  authRequired,
  requireRole('admin'),
  validateBody(
    z.object({
      status: z.enum(['active', 'suspended', 'pending', 'deleted']),
    }),
  ),
  asyncHandler(async (req, res) => {
    const { status } = req.body as { status: string };
    const result = await execute(`UPDATE users SET account_status = ? WHERE user_id = ?`, [
      status,
      req.params.userId,
    ]);
    if (result.affectedRows === 0) throw notFound('User not found');
    res.json({ message: `User status updated to ${status}` });
  }),
);

router.get(
  '/instructors/pending',
  authRequired,
  requireRole('admin'),
  asyncHandler(async (_req, res) => {
    const rows = await query<RowDataPacket[]>(
      `SELECT user_id, username, email, first_name, last_name, affiliation, verification_file, registration_date
         FROM users
        WHERE role = 'instructor' AND account_status = 'pending'
        ORDER BY registration_date DESC`,
    );
    res.json({ pending: rows });
  }),
);

router.post(
  '/:userId/verify',
  authRequired,
  requireRole('admin'),
  validateBody(z.object({ approve: z.boolean() })),
  asyncHandler(async (req, res) => {
    const { approve } = req.body as { approve: boolean };
    const result = await execute(
      `UPDATE users SET account_status = ? WHERE user_id = ? AND role = 'instructor'`,
      [approve ? 'active' : 'suspended', req.params.userId],
    );
    if (result.affectedRows === 0) throw notFound('Instructor not found');
    res.json({ message: approve ? 'Instructor approved' : 'Instructor rejected' });
  }),
);

router.put(
  '/me/vocal-profile',
  authRequired,
  validateBody(
    z.object({
      vocalRangeLow: z.string().max(10),
      vocalRangeHigh: z.string().max(10),
      voiceType: z.string().max(50).optional(),
      skillLevelId: z.string().max(50).optional(),
      targetGoals: z.string().optional(),
      preferredGenres: z.string().max(255).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const b = req.body as {
      vocalRangeLow: string;
      vocalRangeHigh: string;
      voiceType?: string;
      skillLevelId?: string;
      targetGoals?: string;
      preferredGenres?: string;
    };

    let skillLevelId = b.skillLevelId;
    if (!skillLevelId) {
      const def = await query<RowDataPacket[]>(
        `SELECT skill_level_id FROM skill_levels WHERE level_name = 'Beginner' LIMIT 1`,
      );
      skillLevelId = def[0]?.skill_level_id;
    }

    const existing = await query<RowDataPacket[]>(
      `SELECT profile_id FROM vocal_profiles WHERE user_id = ? LIMIT 1`,
      [req.user.sub],
    );
    if (existing.length > 0) {
      await execute(
        `UPDATE vocal_profiles
            SET vocal_range_low = ?, vocal_range_high = ?, voice_type = ?, skill_level_id = ?, target_goals = ?, preferred_genres = ?
          WHERE user_id = ?`,
        [
          b.vocalRangeLow,
          b.vocalRangeHigh,
          b.voiceType ?? null,
          skillLevelId,
          b.targetGoals ?? null,
          b.preferredGenres ?? null,
          req.user.sub,
        ],
      );
    } else {
      await execute(
        `INSERT INTO vocal_profiles
           (profile_id, user_id, vocal_range_low, vocal_range_high, voice_type, skill_level_id, target_goals, preferred_genres)
         VALUES (?,?,?,?,?,?,?,?)`,
        [
          uuid(),
          req.user.sub,
          b.vocalRangeLow,
          b.vocalRangeHigh,
          b.voiceType ?? null,
          skillLevelId,
          b.targetGoals ?? null,
          b.preferredGenres ?? null,
        ],
      );
    }
    res.json({ message: 'Vocal profile saved' });
  }),
);

export default router;
