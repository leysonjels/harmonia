import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { query, execute } from '../db/pool';
import { signToken } from '../utils/jwt';
import { env } from '../config/env';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { authRequired } from '../middleware/auth';
import { badRequest, conflict, unauthorized, notFound } from '../utils/httpError';
import { RowDataPacket } from 'mysql2';

const router = Router();

const baseRegister = {
  username: z.string().min(3).max(50),
  email: z.string().email().max(150),
  password: z.string().min(8).max(100),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  phoneNumber: z.string().max(20).optional().default(''),
  dateOfBirth: z.string().optional(),
};

const studentRegisterSchema = z.object({
  ...baseRegister,
  role: z.literal('student').optional(),
  vocalRangeLow: z.string().max(10).optional(),
  vocalRangeHigh: z.string().max(10).optional(),
  voiceType: z.string().max(50).optional(),
});

const instructorRegisterSchema = z.object({
  ...baseRegister,
  role: z.literal('instructor'),
  affiliation: z.string().min(2).max(150),
  verificationFile: z.string().max(255).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post(
  '/register/student',
  validateBody(studentRegisterSchema),
  asyncHandler(async (req, res) => {
    const b = req.body as z.infer<typeof studentRegisterSchema>;
    const hash = await bcrypt.hash(b.password, env.auth.bcryptRounds);
    const userId = uuid();

    await execute(
      `INSERT INTO users (user_id, username, email, password_hash, first_name, last_name, date_of_birth, phone_number, role, account_status)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [
        userId,
        b.username,
        b.email,
        hash,
        b.firstName,
        b.lastName,
        b.dateOfBirth ?? null,
        b.phoneNumber ?? '',
        'student',
        'active',
      ],
    );

    if (b.vocalRangeLow && b.vocalRangeHigh) {
      const skill = await query<RowDataPacket[]>(
        `SELECT skill_level_id FROM skill_levels WHERE level_name = 'Beginner' LIMIT 1`,
      );
      if (skill.length > 0) {
        await execute(
          `INSERT INTO vocal_profiles (profile_id, user_id, vocal_range_low, vocal_range_high, voice_type, skill_level_id)
           VALUES (?,?,?,?,?,?)`,
          [uuid(), userId, b.vocalRangeLow, b.vocalRangeHigh, b.voiceType ?? null, skill[0].skill_level_id],
        );
      }
    }

    const token = signToken({ sub: userId, role: 'student', email: b.email });
    res.status(201).json({
      token,
      user: { userId, email: b.email, role: 'student', firstName: b.firstName, lastName: b.lastName },
    });
  }),
);

router.post(
  '/register/instructor',
  validateBody(instructorRegisterSchema),
  asyncHandler(async (req, res) => {
    const b = req.body as z.infer<typeof instructorRegisterSchema>;
    const hash = await bcrypt.hash(b.password, env.auth.bcryptRounds);
    const userId = uuid();

    await execute(
      `INSERT INTO users
        (user_id, username, email, password_hash, first_name, last_name, date_of_birth, phone_number, role, affiliation, verification_file, account_status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        userId,
        b.username,
        b.email,
        hash,
        b.firstName,
        b.lastName,
        b.dateOfBirth ?? null,
        b.phoneNumber ?? '',
        'instructor',
        b.affiliation,
        b.verificationFile ?? null,
        'pending',
      ],
    );

    res.status(201).json({
      message: 'Instructor registration submitted. Awaiting admin verification.',
      userId,
    });
  }),
);

router.post(
  '/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const rows = await query<RowDataPacket[]>(
      `SELECT user_id, email, password_hash, role, account_status, first_name, last_name FROM users WHERE email = ? LIMIT 1`,
      [email],
    );
    if (rows.length === 0) throw unauthorized('Invalid credentials');
    const u = rows[0];
    const ok = await bcrypt.compare(password, u.password_hash);
    if (!ok) throw unauthorized('Invalid credentials');
    if (u.account_status === 'suspended') throw unauthorized('Account suspended');
    if (u.account_status === 'pending')
      throw unauthorized('Account pending verification. Contact your administrator.');
    if (u.account_status === 'deleted') throw unauthorized('Account no longer exists');

    await execute(`UPDATE users SET last_login = NOW() WHERE user_id = ?`, [u.user_id]);
    const token = signToken({ sub: u.user_id, role: u.role, email: u.email });
    res.json({
      token,
      user: {
        userId: u.user_id,
        email: u.email,
        role: u.role,
        firstName: u.first_name,
        lastName: u.last_name,
      },
    });
  }),
);

router.get(
  '/me',
  authRequired,
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const rows = await query<RowDataPacket[]>(
      `SELECT user_id, username, email, first_name, last_name, phone_number, role, affiliation,
              profile_image, registration_date, last_login, account_status, subscription_type
         FROM users WHERE user_id = ? LIMIT 1`,
      [req.user.sub],
    );
    if (rows.length === 0) throw notFound('User not found');
    const profile = await query<RowDataPacket[]>(
      `SELECT vp.*, sl.level_name AS skill_level_name
         FROM vocal_profiles vp
         LEFT JOIN skill_levels sl ON sl.skill_level_id = vp.skill_level_id
        WHERE vp.user_id = ? LIMIT 1`,
      [req.user.sub],
    );
    res.json({ user: rows[0], vocalProfile: profile[0] ?? null });
  }),
);

router.post(
  '/change-password',
  authRequired,
  validateBody(
    z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(100),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };
    const rows = await query<RowDataPacket[]>(
      `SELECT password_hash FROM users WHERE user_id = ? LIMIT 1`,
      [req.user.sub],
    );
    if (rows.length === 0) throw notFound('User not found');
    const ok = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!ok) throw badRequest('Current password is incorrect');
    const hash = await bcrypt.hash(newPassword, env.auth.bcryptRounds);
    await execute(`UPDATE users SET password_hash = ? WHERE user_id = ?`, [hash, req.user.sub]);
    res.json({ message: 'Password updated' });
  }),
);

export default router;
