import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { RowDataPacket } from 'mysql2';
import { query, execute } from '../db/pool';
import { authRequired, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { notFound } from '../utils/httpError';

const router = Router();

router.get(
  '/',
  authRequired,
  asyncHandler(async (req, res) => {
    const { category, difficulty, q } = req.query as Record<string, string | undefined>;
    const where: string[] = ['is_active = 1'];
    const params: unknown[] = [];
    if (category) {
      where.push('category = ?');
      params.push(category);
    }
    if (difficulty) {
      where.push('difficulty_level = ?');
      params.push(difficulty);
    }
    if (q) {
      where.push('(exercise_name LIKE ? OR tags LIKE ?)');
      params.push(`%${q}%`, `%${q}%`);
    }
    const rows = await query<RowDataPacket[]>(
      `SELECT exercise_id, exercise_name, exercise_description, category, difficulty_level, target_skill,
              duration_minutes, instructions, target_pattern, tags, audio_reference_url
         FROM exercises
        WHERE ${where.join(' AND ')}
        ORDER BY difficulty_level, exercise_name`,
      params,
    );
    res.json({ exercises: rows });
  }),
);

router.get(
  '/:id',
  authRequired,
  asyncHandler(async (req, res) => {
    const rows = await query<RowDataPacket[]>(
      `SELECT * FROM exercises WHERE exercise_id = ? LIMIT 1`,
      [req.params.id],
    );
    if (rows.length === 0) throw notFound('Exercise not found');
    res.json(rows[0]);
  }),
);

const exerciseSchema = z.object({
  exerciseName: z.string().min(2).max(150),
  exerciseDescription: z.string().min(2),
  category: z.enum(['pitch', 'tone', 'expression', 'performance']),
  difficultyLevel: z.enum(['beginner', 'intermediate', 'advanced']),
  targetSkill: z.string().min(2).max(100),
  durationMinutes: z.number().int().min(1).max(120).optional(),
  instructions: z.string().min(2),
  targetPattern: z.unknown().optional(),
  tags: z.string().max(255).optional(),
  audioReferenceUrl: z.string().max(255).optional(),
});

router.post(
  '/',
  authRequired,
  requireRole('instructor', 'admin'),
  validateBody(exerciseSchema),
  asyncHandler(async (req, res) => {
    const b = req.body as z.infer<typeof exerciseSchema>;
    const id = uuid();
    await execute(
      `INSERT INTO exercises
         (exercise_id, exercise_name, exercise_description, category, difficulty_level, target_skill,
          duration_minutes, instructions, target_pattern, tags, audio_reference_url, is_active, created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        id,
        b.exerciseName,
        b.exerciseDescription,
        b.category,
        b.difficultyLevel,
        b.targetSkill,
        b.durationMinutes ?? null,
        b.instructions,
        b.targetPattern ? JSON.stringify(b.targetPattern) : null,
        b.tags ?? null,
        b.audioReferenceUrl ?? null,
        1,
        req.user!.sub,
      ],
    );
    res.status(201).json({ exerciseId: id });
  }),
);

router.patch(
  '/:id',
  authRequired,
  requireRole('instructor', 'admin'),
  validateBody(exerciseSchema.partial()),
  asyncHandler(async (req, res) => {
    const b = req.body as Partial<z.infer<typeof exerciseSchema>>;
    const map: Record<string, string> = {
      exerciseName: 'exercise_name',
      exerciseDescription: 'exercise_description',
      category: 'category',
      difficultyLevel: 'difficulty_level',
      targetSkill: 'target_skill',
      durationMinutes: 'duration_minutes',
      instructions: 'instructions',
      tags: 'tags',
      audioReferenceUrl: 'audio_reference_url',
    };
    const fields: string[] = [];
    const params: unknown[] = [];
    for (const [k, col] of Object.entries(map)) {
      const v = (b as Record<string, unknown>)[k];
      if (v !== undefined) {
        fields.push(`${col} = ?`);
        params.push(v);
      }
    }
    if (b.targetPattern !== undefined) {
      fields.push('target_pattern = ?');
      params.push(b.targetPattern === null ? null : JSON.stringify(b.targetPattern));
    }
    if (fields.length === 0) {
      res.json({ message: 'No changes' });
      return;
    }
    params.push(req.params.id);
    const r = await execute(`UPDATE exercises SET ${fields.join(', ')} WHERE exercise_id = ?`, params);
    if (r.affectedRows === 0) throw notFound('Exercise not found');
    res.json({ message: 'Exercise updated' });
  }),
);

router.delete(
  '/:id',
  authRequired,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const r = await execute(`UPDATE exercises SET is_active = 0 WHERE exercise_id = ?`, [
      req.params.id,
    ]);
    if (r.affectedRows === 0) throw notFound('Exercise not found');
    res.json({ message: 'Exercise deactivated' });
  }),
);

export default router;
