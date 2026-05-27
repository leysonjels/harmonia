import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { RowDataPacket } from 'mysql2';
import { query, execute } from '../db/pool';
import { authRequired, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { unauthorized } from '../utils/httpError';

const router = Router();

router.post(
  '/',
  authRequired,
  requireRole('instructor', 'admin'),
  validateBody(
    z.object({
      studentId: z.string().min(1).max(50),
      exerciseId: z.string().min(1).max(50),
      dueDate: z.string().optional(),
      notes: z.string().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const b = req.body as { studentId: string; exerciseId: string; dueDate?: string; notes?: string };
    const id = uuid();
    await execute(
      `INSERT INTO exercise_assignments
         (assignment_id, instructor_id, student_id, exercise_id, due_date, status, notes)
       VALUES (?,?,?,?,?,?,?)`,
      [id, req.user.sub, b.studentId, b.exerciseId, b.dueDate ?? null, 'pending', b.notes ?? null],
    );
    await execute(
      `INSERT INTO notifications (notification_id, user_id, notification_type, title, message, is_read)
       VALUES (?,?,?,?,?,?)`,
      [
        uuid(),
        b.studentId,
        'reminder',
        'New exercise assigned',
        'Your instructor assigned a new exercise. Open Exercises to start.',
        0,
      ],
    );
    res.status(201).json({ assignmentId: id });
  }),
);

router.get(
  '/mine',
  authRequired,
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const rows = await query<RowDataPacket[]>(
      `SELECT a.assignment_id, a.exercise_id, e.exercise_name, e.category, e.difficulty_level,
              a.assigned_date, a.due_date, a.status, a.notes,
              u.first_name AS instructor_first_name, u.last_name AS instructor_last_name
         FROM exercise_assignments a
         JOIN exercises e ON e.exercise_id = a.exercise_id
         JOIN users u ON u.user_id = a.instructor_id
        WHERE a.student_id = ?
        ORDER BY (a.status = 'pending') DESC, a.assigned_date DESC`,
      [req.user.sub],
    );
    res.json({ assignments: rows });
  }),
);

router.get(
  '/issued',
  authRequired,
  requireRole('instructor', 'admin'),
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const rows = await query<RowDataPacket[]>(
      `SELECT a.*, e.exercise_name, s.first_name, s.last_name
         FROM exercise_assignments a
         JOIN exercises e ON e.exercise_id = a.exercise_id
         JOIN users s ON s.user_id = a.student_id
        WHERE a.instructor_id = ?
        ORDER BY a.assigned_date DESC`,
      [req.user.sub],
    );
    res.json({ assignments: rows });
  }),
);

export default router;
