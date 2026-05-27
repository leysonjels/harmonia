-- Harmonia initial schema
-- Mirrors the Data Dictionary (Tables 1-12) from the spec document.
-- MySQL 8.x compatible. InnoDB + utf8mb4.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. User -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    user_id            VARCHAR(50)  NOT NULL,
    username           VARCHAR(100) NOT NULL,
    email              VARCHAR(150) NOT NULL,
    password_hash      VARCHAR(255) NOT NULL,
    first_name         VARCHAR(100) NOT NULL,
    last_name          VARCHAR(100) NOT NULL,
    date_of_birth      DATE         NULL,
    phone_number       VARCHAR(20)  NOT NULL DEFAULT '',
    role               ENUM('student','instructor','admin') NOT NULL DEFAULT 'student',
    affiliation        VARCHAR(150) NULL,
    verification_file  VARCHAR(255) NULL,
    profile_image      VARCHAR(255) NULL,
    registration_date  DATETIME     NULL DEFAULT CURRENT_TIMESTAMP,
    last_login         DATETIME     NULL,
    account_status     ENUM('active','suspended','pending','deleted') NOT NULL DEFAULT 'pending',
    subscription_type  ENUM('free','premium','pro') NULL DEFAULT 'free',
    PRIMARY KEY (user_id),
    UNIQUE KEY uq_users_email (email),
    UNIQUE KEY uq_users_username (username),
    KEY idx_users_role (role),
    KEY idx_users_status (account_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Skill Level ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS skill_levels (
    skill_level_id     VARCHAR(50)  NOT NULL,
    level_name         VARCHAR(50)  NOT NULL,
    level_description  TEXT         NULL,
    min_score          INT          NOT NULL,
    max_score          INT          NOT NULL,
    PRIMARY KEY (skill_level_id),
    UNIQUE KEY uq_skill_levels_name (level_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Vocal Profile ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS vocal_profiles (
    profile_id         VARCHAR(50)  NOT NULL,
    user_id            VARCHAR(50)  NOT NULL,
    vocal_range_low    VARCHAR(10)  NOT NULL,
    vocal_range_high   VARCHAR(10)  NOT NULL,
    voice_type         VARCHAR(50)  NULL,
    skill_level_id     VARCHAR(50)  NOT NULL,
    target_goals       TEXT         NULL,
    preferred_genres   VARCHAR(255) NULL,
    created_date       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_updated       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (profile_id),
    UNIQUE KEY uq_vocal_profile_user (user_id),
    KEY idx_vocal_profile_skill (skill_level_id),
    CONSTRAINT fk_vocal_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_vocal_skill FOREIGN KEY (skill_level_id) REFERENCES skill_levels(skill_level_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Exercise ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS exercises (
    exercise_id           VARCHAR(50)  NOT NULL,
    exercise_name         VARCHAR(150) NOT NULL,
    exercise_description  TEXT         NOT NULL,
    category              ENUM('pitch','tone','expression','performance') NOT NULL,
    difficulty_level      ENUM('beginner','intermediate','advanced') NOT NULL,
    target_skill          VARCHAR(100) NOT NULL,
    duration_minutes      INT          NULL,
    instructions          TEXT         NOT NULL,
    audio_reference_url   VARCHAR(255) NULL,
    target_pattern        JSON         NULL,
    tags                  VARCHAR(255) NULL,
    is_active             TINYINT(1)   NOT NULL DEFAULT 1,
    created_by            VARCHAR(50)  NULL,
    created_date          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (exercise_id),
    KEY idx_exercise_category (category),
    KEY idx_exercise_difficulty (difficulty_level),
    KEY idx_exercise_active (is_active),
    CONSTRAINT fk_exercise_creator FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Genre ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS genres (
    genre_id           VARCHAR(50)  NOT NULL,
    genre_name         VARCHAR(100) NOT NULL,
    genre_description  TEXT         NULL,
    PRIMARY KEY (genre_id),
    UNIQUE KEY uq_genres_name (genre_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Practice Session -------------------------------------------------------
CREATE TABLE IF NOT EXISTS practice_sessions (
    session_id         VARCHAR(50)  NOT NULL,
    user_id            VARCHAR(50)  NOT NULL,
    exercise_id        VARCHAR(50)  NULL,
    mode               ENUM('live','exercise') NOT NULL DEFAULT 'live',
    session_date       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    duration_seconds   INT          NOT NULL DEFAULT 0,
    start_time         DATETIME     NOT NULL,
    end_time           DATETIME     NULL,
    completion_status  ENUM('completed','incomplete','abandoned','in_progress') NOT NULL DEFAULT 'in_progress',
    overall_score      DECIMAL(5,2) NULL,
    device_type        VARCHAR(50)  NULL,
    device_info        VARCHAR(255) NULL,
    notes              TEXT         NULL,
    PRIMARY KEY (session_id),
    KEY idx_sessions_user (user_id),
    KEY idx_sessions_exercise (exercise_id),
    KEY idx_sessions_date (session_date),
    CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_session_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(exercise_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Practice Metric / Performance Metric -----------------------------------
CREATE TABLE IF NOT EXISTS practice_metrics (
    metric_id           VARCHAR(50)  NOT NULL,
    session_id          VARCHAR(50)  NOT NULL,
    recorded_at         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    pitch_accuracy      DECIMAL(5,2) NULL,
    mean_cents_error    DECIMAL(6,2) NULL,
    stability_score     DECIMAL(5,2) NULL,
    tone_quality        DECIMAL(5,2) NULL,
    expression_score    DECIMAL(5,2) NULL,
    rhythm_accuracy     DECIMAL(5,2) NULL,
    breath_control      DECIMAL(5,2) NULL,
    volume_consistency  DECIMAL(5,2) NULL,
    range_min_hz        DECIMAL(8,2) NULL,
    range_max_hz        DECIMAL(8,2) NULL,
    audio_recording_url VARCHAR(255) NULL,
    PRIMARY KEY (metric_id),
    KEY idx_metric_session (session_id),
    CONSTRAINT fk_metric_session FOREIGN KEY (session_id) REFERENCES practice_sessions(session_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Feedback --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS feedback (
    feedback_id            VARCHAR(50)  NOT NULL,
    session_id             VARCHAR(50)  NOT NULL,
    user_id                VARCHAR(50)  NOT NULL,
    feedback_date          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    feedback_type          ENUM('pitch','tone','expression','general') NOT NULL DEFAULT 'general',
    feedback_text          TEXT         NOT NULL,
    strengths              TEXT         NULL,
    areas_for_improvement  TEXT         NULL,
    recommended_exercises  VARCHAR(255) NULL,
    is_read                TINYINT(1)   NOT NULL DEFAULT 0,
    PRIMARY KEY (feedback_id),
    KEY idx_feedback_session (session_id),
    KEY idx_feedback_user (user_id),
    CONSTRAINT fk_feedback_session FOREIGN KEY (session_id) REFERENCES practice_sessions(session_id) ON DELETE CASCADE,
    CONSTRAINT fk_feedback_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Progress Tracking -----------------------------------------------------
CREATE TABLE IF NOT EXISTS progress_tracking (
    progress_id            VARCHAR(50)  NOT NULL,
    user_id                VARCHAR(50)  NOT NULL,
    tracking_date          DATE         NOT NULL,
    skill_category         VARCHAR(50)  NOT NULL,
    current_score          DECIMAL(5,2) NOT NULL,
    previous_score         DECIMAL(5,2) NULL,
    improvement_percentage DECIMAL(5,2) NULL,
    milestone_achieved     TINYINT(1)   NOT NULL DEFAULT 0,
    notes                  TEXT         NULL,
    PRIMARY KEY (progress_id),
    KEY idx_progress_user (user_id),
    KEY idx_progress_date (tracking_date),
    CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. User Goals -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_goals (
    goal_id           VARCHAR(50)  NOT NULL,
    user_id           VARCHAR(50)  NOT NULL,
    goal_description  VARCHAR(255) NOT NULL,
    target_date       DATE         NULL,
    current_progress  INT          NOT NULL DEFAULT 0,
    status            ENUM('active','completed','abandoned') NOT NULL DEFAULT 'active',
    created_date      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_date    DATETIME     NULL,
    PRIMARY KEY (goal_id),
    KEY idx_goal_user (user_id),
    KEY idx_goal_status (status),
    CONSTRAINT fk_goal_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Exercise History -----------------------------------------------------
CREATE TABLE IF NOT EXISTS exercise_history (
    history_id          VARCHAR(50)  NOT NULL,
    user_id             VARCHAR(50)  NOT NULL,
    exercise_id         VARCHAR(50)  NOT NULL,
    session_id          VARCHAR(50)  NOT NULL,
    completed_date      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    score_achieved      DECIMAL(5,2) NULL,
    attempts_count      INT          NOT NULL DEFAULT 1,
    time_spent_seconds  INT          NULL,
    PRIMARY KEY (history_id),
    KEY idx_history_user (user_id),
    KEY idx_history_exercise (exercise_id),
    KEY idx_history_session (session_id),
    CONSTRAINT fk_history_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_history_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(exercise_id) ON DELETE CASCADE,
    CONSTRAINT fk_history_session FOREIGN KEY (session_id) REFERENCES practice_sessions(session_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Notifications --------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    notification_id    VARCHAR(50)  NOT NULL,
    user_id            VARCHAR(50)  NOT NULL,
    notification_type  ENUM('reminder','achievement','feedback','system') NOT NULL,
    title              VARCHAR(150) NOT NULL,
    message            TEXT         NOT NULL,
    is_read            TINYINT(1)   NOT NULL DEFAULT 0,
    created_date       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    read_date          DATETIME     NULL,
    PRIMARY KEY (notification_id),
    KEY idx_notif_user (user_id),
    KEY idx_notif_read (is_read),
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Progress milestones (from Practice Sessions / Progress section) ----------
CREATE TABLE IF NOT EXISTS progress_milestones (
    progress_milestone_id VARCHAR(50) NOT NULL,
    user_id               VARCHAR(50) NOT NULL,
    milestone_type        VARCHAR(80) NOT NULL,
    milestone_data        JSON        NULL,
    achieved_datetime     DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (progress_milestone_id),
    KEY idx_milestone_user (user_id),
    CONSTRAINT fk_milestone_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Exercise assignments (instructor -> student) -----------------------------
CREATE TABLE IF NOT EXISTS exercise_assignments (
    assignment_id    VARCHAR(50) NOT NULL,
    instructor_id    VARCHAR(50) NOT NULL,
    student_id       VARCHAR(50) NOT NULL,
    exercise_id      VARCHAR(50) NOT NULL,
    assigned_date    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    due_date         DATE        NULL,
    status           ENUM('pending','completed','overdue') NOT NULL DEFAULT 'pending',
    notes            TEXT        NULL,
    PRIMARY KEY (assignment_id),
    KEY idx_assign_student (student_id),
    KEY idx_assign_instructor (instructor_id),
    CONSTRAINT fk_assign_instructor FOREIGN KEY (instructor_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_assign_student FOREIGN KEY (student_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_assign_exercise FOREIGN KEY (exercise_id) REFERENCES exercises(exercise_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
