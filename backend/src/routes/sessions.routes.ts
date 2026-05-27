import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { z } from 'zod';
import { RowDataPacket } from 'mysql2';
import { query, execute, withTransaction } from '../db/pool';
import { authRequired } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { forbidden, notFound, unauthorized } from '../utils/httpError';
import { generateFeedback } from '../services/feedback.service';

const router = Router();

const startSchema = z.object({
  mode: z.enum(['live', 'exercise']),
  exerciseId: z.string().max(50).optional(),
  deviceType: z.string().max(50).optional(),
  deviceInfo: z.string().max(255).optional(),
});

router.post(
  '/start',
  authRequired,
  validateBody(startSchema),
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const b = req.body as z.infer<typeof startSchema>;
    const id = uuid();
    await execute(
      `INSERT INTO practice_sessions
         (session_id, user_id, exercise_id, mode, session_date, start_time, completion_status, device_type, device_info)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [
        id,
        req.user.sub,
        b.exerciseId ?? null,
        b.mode,
        new Date(),
        new Date(),
        'in_progress',
        b.deviceType ?? null,
        b.deviceInfo ?? null,
      ],
    );
    res.status(201).json({ sessionId: id });
  }),
);

const finishSchema = z.object({
  metrics: z.object({
    pitchAccuracy: z.number().min(0).max(100).optional(),
    meanCentsError: z.number().min(0).max(1200).optional(),
    stabilityScore: z.number().min(0).max(100).optional(),
    toneQuality: z.number().min(0).max(100).optional(),
    expressionScore: z.number().min(0).max(100).optional(),
    rhythmAccuracy: z.number().min(0).max(100).optional(),
    breathControl: z.number().min(0).max(100).optional(),
    volumeConsistency: z.number().min(0).max(100).optional(),
    rangeMinHz: z.number().min(0).max(5000).optional(),
    rangeMaxHz: z.number().min(0).max(5000).optional(),
  }),
  audioRecordingUrl: z.string().max(255).optional(),
  status: z.enum(['completed', 'incomplete', 'abandoned']).default('completed'),
  notes: z.string().optional(),
});

router.post(
  '/:id/finish',
  authRequired,
  validateBody(finishSchema),
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const sessionId = req.params.id;
    const b = req.body as z.infer<typeof finishSchema>;

    const rows = await query<RowDataPacket[]>(
      `SELECT user_id, exercise_id, start_time FROM practice_sessions WHERE session_id = ? LIMIT 1`,
      [sessionId],
    );
    if (rows.length === 0) throw notFound('Session not found');
    if (rows[0].user_id !== req.user.sub && req.user.role !== 'admin')
      throw forbidden('Cannot finish another user session');

    const overallScore = computeOverall(b.metrics);
    const endedAt = new Date();
    const startedAt = new Date(rows[0].start_time);
    const durationSec = Math.max(0, Math.round((endedAt.getTime() - startedAt.getTime()) / 1000));

    await withTransaction(async (conn) => {
      await conn.execute(
        `UPDATE practice_sessions
            SET end_time = ?, duration_seconds = ?, completion_status = ?, overall_score = ?, notes = ?
          WHERE session_id = ?`,
        [endedAt, durationSec, b.status, overallScore, b.notes ?? null, sessionId],
      );

      await conn.execute(
        `INSERT INTO practice_metrics
           (metric_id, session_id, recorded_at, pitch_accuracy, mean_cents_error, stability_score,
            tone_quality, expression_score, rhythm_accuracy, breath_control, volume_consistency,
            range_min_hz, range_max_hz, audio_recording_url)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          uuid(),
          sessionId,
          endedAt,
          b.metrics.pitchAccuracy ?? null,
          b.metrics.meanCentsError ?? null,
          b.metrics.stabilityScore ?? null,
          b.metrics.toneQuality ?? null,
          b.metrics.expressionScore ?? null,
          b.metrics.rhythmAccuracy ?? null,
          b.metrics.breathControl ?? null,
          b.metrics.volumeConsistency ?? null,
          b.metrics.rangeMinHz ?? null,
          b.metrics.rangeMaxHz ?? null,
          b.audioRecordingUrl ?? null,
        ],
      );

      const fb = generateFeedback(b.metrics);
      await conn.execute(
        `INSERT INTO feedback
           (feedback_id, session_id, user_id, feedback_date, feedback_type, feedback_text,
            strengths, areas_for_improvement, recommended_exercises, is_read)
         VALUES (?,?,?,?,?,?,?,?,?,?)`,
        [
          uuid(),
          sessionId,
          req.user!.sub,
          endedAt,
          fb.type,
          fb.text,
          fb.strengths,
          fb.areasForImprovement,
          fb.recommendedExercises,
          0,
        ],
      );

      if (rows[0].exercise_id) {
        await conn.execute(
          `INSERT INTO exercise_history
             (history_id, user_id, exercise_id, session_id, completed_date, score_achieved, attempts_count, time_spent_seconds)
           VALUES (?,?,?,?,?,?,?,?)`,
          [uuid(), req.user!.sub, rows[0].exercise_id, sessionId, endedAt, overallScore, 1, durationSec],
        );
      }

      await conn.execute(
        `INSERT INTO notifications (notification_id, user_id, notification_type, title, message, is_read)
         VALUES (?,?,?,?,?,?)`,
        [
          uuid(),
          req.user!.sub,
          'feedback',
          'Session feedback ready',
          'Your latest practice session has been scored. Tap to review your feedback.',
          0,
        ],
      );
    });

    res.json({ message: 'Session finished', sessionId, overallScore });
  }),
);

router.get(
  '/mine',
  authRequired,
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const rows = await query<RowDataPacket[]>(
      `SELECT s.session_id, s.mode, s.exercise_id, e.exercise_name, s.start_time, s.end_time,
              s.duration_seconds, s.completion_status, s.overall_score
         FROM practice_sessions s
         LEFT JOIN exercises e ON e.exercise_id = s.exercise_id
        WHERE s.user_id = ?
        ORDER BY s.start_time DESC
        LIMIT 100`,
      [req.user.sub],
    );
    res.json({ sessions: rows });
  }),
);

router.get(
  '/:id',
  authRequired,
  asyncHandler(async (req, res) => {
    if (!req.user) throw unauthorized();
    const sessions = await query<RowDataPacket[]>(
      `SELECT s.*, e.exercise_name
         FROM practice_sessions s
         LEFT JOIN exercises e ON e.exercise_id = s.exercise_id
        WHERE s.session_id = ? LIMIT 1`,
      [req.params.id],
    );
    if (sessions.length === 0) throw notFound('Session not found');
    if (sessions[0].user_id !== req.user.sub && req.user.role === 'student')
      throw forbidden('Cannot view another user session');

    const metrics = await query<RowDataPacket[]>(
      `SELECT * FROM practice_metrics WHERE session_id = ? ORDER BY recorded_at`,
      [req.params.id],
    );
    const fb = await query<RowDataPacket[]>(
      `SELECT * FROM feedback WHERE session_id = ? ORDER BY feedback_date DESC LIMIT 1`,
      [req.params.id],
    );

    res.json({ session: sessions[0], metrics, feedback: fb[0] ?? null });
  }),
);

function computeOverall(m: z.infer<typeof finishSchema>['metrics']): number {
  const parts: number[] = [];
  if (m.pitchAccuracy !== undefined) parts.push(m.pitchAccuracy);
  if (m.stabilityScore !== undefined) parts.push(m.stabilityScore);
  if (m.toneQuality !== undefined) parts.push(m.toneQuality);
  if (m.rhythmAccuracy !== undefined) parts.push(m.rhythmAccuracy);
  if (m.expressionScore !== undefined) parts.push(m.expressionScore);
  if (parts.length === 0) return 0;
  const avg = parts.reduce((a, b) => a + b, 0) / parts.length;
  return Math.round(avg * 100) / 100;
}

export default router;
