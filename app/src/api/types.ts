export type Role = 'student' | 'instructor' | 'admin';

export interface AuthUser {
  userId: string;
  email: string;
  role: Role;
  firstName: string;
  lastName: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export interface Exercise {
  exercise_id: string;
  exercise_name: string;
  exercise_description: string;
  category: 'pitch' | 'tone' | 'expression' | 'performance';
  difficulty_level: 'beginner' | 'intermediate' | 'advanced';
  target_skill: string;
  duration_minutes: number | null;
  instructions: string;
  target_pattern: unknown;
  tags: string | null;
  audio_reference_url: string | null;
}

export interface PracticeSession {
  session_id: string;
  mode: 'live' | 'exercise';
  exercise_id: string | null;
  exercise_name: string | null;
  start_time: string;
  end_time: string | null;
  duration_seconds: number;
  completion_status: string;
  overall_score: number | null;
}

export interface SessionDetail {
  session: PracticeSession;
  metrics: Array<{
    metric_id: string;
    pitch_accuracy: number | null;
    mean_cents_error: number | null;
    stability_score: number | null;
    tone_quality: number | null;
    expression_score: number | null;
    rhythm_accuracy: number | null;
    breath_control: number | null;
    volume_consistency: number | null;
    range_min_hz: number | null;
    range_max_hz: number | null;
  }>;
  feedback: {
    feedback_id: string;
    feedback_type: string;
    feedback_text: string;
    strengths: string | null;
    areas_for_improvement: string | null;
    recommended_exercises: string | null;
    feedback_date: string;
    is_read: number;
  } | null;
}

export interface SessionMetricsInput {
  pitchAccuracy?: number;
  meanCentsError?: number;
  stabilityScore?: number;
  toneQuality?: number;
  expressionScore?: number;
  rhythmAccuracy?: number;
  breathControl?: number;
  volumeConsistency?: number;
  rangeMinHz?: number;
  rangeMaxHz?: number;
}

export interface ProgressSummary {
  totals: {
    total_sessions: number;
    avg_score: number;
    total_seconds: number;
  };
  streakDays: number;
  recent: Array<{
    tracking_date: string;
    skill_category: string;
    current_score: number;
    previous_score: number | null;
    improvement_percentage: number | null;
  }>;
  milestones: Array<{
    progress_milestone_id: string;
    milestone_type: string;
    milestone_data: unknown;
    achieved_datetime: string;
  }>;
}

export interface Notification {
  notification_id: string;
  notification_type: 'reminder' | 'achievement' | 'feedback' | 'system';
  title: string;
  message: string;
  is_read: number;
  created_date: string;
  read_date: string | null;
}

export interface FeedbackItem {
  feedback_id: string;
  feedback_date: string;
  feedback_type: string;
  feedback_text: string;
  strengths: string | null;
  areas_for_improvement: string | null;
  recommended_exercises: string | null;
  is_read: number;
  exercise_name: string | null;
}
