import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { pool } from './pool';
import { env } from '../config/env';

const PASSWORD = 'Harmonia123!';

async function seed(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    console.log('[seed] truncating data tables');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    const tables = [
      'exercise_assignments',
      'progress_milestones',
      'notifications',
      'exercise_history',
      'user_goals',
      'progress_tracking',
      'feedback',
      'practice_metrics',
      'practice_sessions',
      'exercises',
      'genres',
      'vocal_profiles',
      'skill_levels',
      'users',
    ];
    for (const t of tables) await conn.query(`TRUNCATE TABLE \`${t}\``);
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    const hash = await bcrypt.hash(PASSWORD, env.auth.bcryptRounds);

    // ── skill levels ──────────────────────────────────────────────────────
    const skill = {
      beginner: uuid(),
      intermediate: uuid(),
      advanced: uuid(),
    };
    await conn.query(
      `INSERT INTO skill_levels (skill_level_id, level_name, level_description, min_score, max_score) VALUES ?`,
      [
        [
          [skill.beginner, 'Beginner', 'New to vocal training. Building basic pitch awareness.', 0, 40],
          [skill.intermediate, 'Intermediate', 'Consistent pitch and growing range.', 41, 75],
          [skill.advanced, 'Advanced', 'Strong control, tone, and expression.', 76, 100],
        ],
      ],
    );

    // ── genres ────────────────────────────────────────────────────────────
    const genres = [
      ['Pop', 'Modern popular music.'],
      ['Classical', 'Western classical and operatic.'],
      ['R&B', 'Rhythm and blues, soul.'],
      ['Jazz', 'Jazz standards and improvisation.'],
      ['Musical Theatre', 'Stage and Broadway repertoire.'],
      ['Rock', 'Rock and alternative.'],
    ];
    await conn.query(
      `INSERT INTO genres (genre_id, genre_name, genre_description) VALUES ?`,
      [genres.map(([n, d]) => [uuid(), n, d])],
    );

    // ── users ─────────────────────────────────────────────────────────────
    const adminId = uuid();
    const instructorId = uuid();
    const student1Id = uuid();
    const student2Id = uuid();

    await conn.query(
      `INSERT INTO users
       (user_id, username, email, password_hash, first_name, last_name, phone_number, role, affiliation, account_status, subscription_type)
       VALUES ?`,
      [
        [
          [adminId, 'admin', 'admin@harmonia.app', hash, 'Sys', 'Admin', '+639170000001', 'admin', null, 'active', 'pro'],
          [instructorId, 'coach_maria', 'maria@uc-banilad.edu', hash, 'Maria', 'Reyes', '+639170000002', 'instructor', 'University of Cebu - Banilad', 'active', 'pro'],
          [student1Id, 'student_juan', 'juan@student.uc.edu.ph', hash, 'Juan', 'Dela Cruz', '+639170000003', 'student', null, 'active', 'free'],
          [student2Id, 'student_ana', 'ana@student.uc.edu.ph', hash, 'Ana', 'Santos', '+639170000004', 'student', null, 'active', 'premium'],
        ],
      ],
    );

    // ── vocal profiles for the two students ──────────────────────────────
    await conn.query(
      `INSERT INTO vocal_profiles
       (profile_id, user_id, vocal_range_low, vocal_range_high, voice_type, skill_level_id, target_goals, preferred_genres)
       VALUES ?`,
      [
        [
          [uuid(), student1Id, 'C3', 'G4', 'Tenor', skill.beginner, 'Expand range and improve pitch consistency.', 'Pop, R&B'],
          [uuid(), student2Id, 'A3', 'C5', 'Soprano', skill.intermediate, 'Strengthen breath support, prepare for recital.', 'Classical, Musical Theatre'],
        ],
      ],
    );

    // ── exercises ─────────────────────────────────────────────────────────
    const ex = {
      intervals: uuid(),
      scales: uuid(),
      vowels: uuid(),
      sustain: uuid(),
      breath: uuid(),
      legato: uuid(),
    };
    await conn.query(
      `INSERT INTO exercises
       (exercise_id, exercise_name, exercise_description, category, difficulty_level, target_skill, duration_minutes, instructions, target_pattern, tags, is_active, created_by)
       VALUES ?`,
      [
        [
          [
            ex.intervals,
            'Interval Drills (Major 3rds)',
            'Sing ascending and descending major third intervals against a reference tone.',
            'pitch', 'beginner', 'Pitch accuracy',
            5,
            '1) Listen to the reference tone.\n2) Sing the target interval on "ah".\n3) Match the highlighted pitch line.',
            JSON.stringify({ rootHz: 261.63, intervals: [0, 4, 0, 4, 0], noteDurationMs: 1500 }),
            'pitch,intervals,beginner', 1, instructorId,
          ],
          [
            ex.scales,
            'C Major Scale Run',
            'Ascending and descending C major scale to develop pitch consistency.',
            'pitch', 'beginner', 'Scale accuracy',
            4,
            '1) Inhale calmly.\n2) Sing C-D-E-F-G-F-E-D-C on "la".\n3) Keep tempo steady.',
            JSON.stringify({ scale: 'C_major', tempoBpm: 80 }),
            'pitch,scale,beginner', 1, instructorId,
          ],
          [
            ex.vowels,
            'Vowel Resonance (A-E-I-O-U)',
            'Sustain each vowel on a comfortable note to develop tone quality.',
            'tone', 'intermediate', 'Tone & resonance',
            6,
            '1) Choose a mid-range comfortable note.\n2) Sustain each vowel 6 seconds.\n3) Keep volume consistent.',
            JSON.stringify({ holdSec: 6, vowels: ['a', 'e', 'i', 'o', 'u'] }),
            'tone,vowels,intermediate', 1, instructorId,
          ],
          [
            ex.sustain,
            'Sustained Note (8s)',
            'Hold a single pitch steadily for 8 seconds.',
            'tone', 'beginner', 'Pitch stability',
            3,
            'Inhale fully, sing "ah" on the target pitch, keep it steady for 8 seconds.',
            JSON.stringify({ holdSec: 8 }),
            'tone,sustain,beginner', 1, instructorId,
          ],
          [
            ex.breath,
            'Breath Support — Lip Trills',
            'Lip trill exercises to strengthen breath support and consistency.',
            'performance', 'beginner', 'Breath control',
            4,
            'Relax lips, exhale steadily while producing a lip trill at a comfortable pitch.',
            null,
            'breath,warmup,beginner', 1, instructorId,
          ],
          [
            ex.legato,
            'Legato Phrasing',
            'Smooth, connected note transitions on a 5-note pattern.',
            'expression', 'advanced', 'Phrasing & legato',
            7,
            'Sing 1-2-3-2-1 on "ah" with smooth transitions and no breaks.',
            JSON.stringify({ pattern: [0, 2, 4, 2, 0] }),
            'expression,legato,advanced', 1, instructorId,
          ],
        ],
      ],
    );

    // ── a sample past session for student1 with metrics + feedback ───────
    const session1 = uuid();
    const startedAt = new Date(Date.now() - 1000 * 60 * 60 * 24 * 2);
    const endedAt = new Date(startedAt.getTime() + 1000 * 60 * 8);
    await conn.query(
      `INSERT INTO practice_sessions
       (session_id, user_id, exercise_id, mode, session_date, duration_seconds, start_time, end_time, completion_status, overall_score, device_type)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [session1, student1Id, ex.intervals, 'exercise', startedAt, 480, startedAt, endedAt, 'completed', 78.5, 'Mobile'],
    );
    await conn.query(
      `INSERT INTO practice_metrics
       (metric_id, session_id, recorded_at, pitch_accuracy, mean_cents_error, stability_score, tone_quality, expression_score, rhythm_accuracy, breath_control, volume_consistency, range_min_hz, range_max_hz)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [uuid(), session1, endedAt, 78.5, 18.2, 82.1, 74.0, 70.5, 80.0, 65.0, 72.0, 130.81, 392.0],
    );
    await conn.query(
      `INSERT INTO feedback
       (feedback_id, session_id, user_id, feedback_date, feedback_type, feedback_text, strengths, areas_for_improvement, recommended_exercises, is_read)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [
        uuid(), session1, student1Id, endedAt, 'general',
        'Solid first attempt. Pitch accuracy is above average for beginners. Work on breath support.',
        'Steady pitch on lower notes; good rhythm.',
        'Mean cents error 18 — aim for under 10. Breath support can be more consistent on long notes.',
        'Breath Support — Lip Trills, Sustained Note (8s)',
        0,
      ],
    );

    // ── progress tracking + a milestone + a goal + a notification ────────
    await conn.query(
      `INSERT INTO progress_tracking
       (progress_id, user_id, tracking_date, skill_category, current_score, previous_score, improvement_percentage, milestone_achieved, notes)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [uuid(), student1Id, new Date(), 'Pitch', 78.5, 72.0, 9.03, 0, 'Improvement on interval drills.'],
    );
    await conn.query(
      `INSERT INTO progress_milestones (progress_milestone_id, user_id, milestone_type, milestone_data)
       VALUES (?,?,?,?)`,
      [uuid(), student1Id, 'Streak7', JSON.stringify({ days: 7 })],
    );
    await conn.query(
      `INSERT INTO user_goals (goal_id, user_id, goal_description, target_date, current_progress, status)
       VALUES (?,?,?,?,?,?)`,
      [uuid(), student1Id, 'Hit 85% pitch accuracy on interval drills', null, 60, 'active'],
    );
    await conn.query(
      `INSERT INTO notifications (notification_id, user_id, notification_type, title, message, is_read)
       VALUES (?,?,?,?,?,?)`,
      [uuid(), student1Id, 'feedback', 'New feedback ready', 'Your latest practice session has feedback. Tap to review.', 0],
    );

    await conn.commit();
    console.log('[seed] complete');
    console.log('[seed] Login credentials (all use password: %s):', PASSWORD);
    console.log('         admin@harmonia.app           (admin)');
    console.log('         maria@uc-banilad.edu         (instructor)');
    console.log('         juan@student.uc.edu.ph       (student)');
    console.log('         ana@student.uc.edu.ph        (student)');
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

(async () => {
  try {
    await seed();
    process.exit(0);
  } catch (err) {
    console.error('[seed] failed:', err);
    process.exit(1);
  }
})();
