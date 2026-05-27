# Harmonia Backend

REST API for the **Harmonia** vocal training platform — student singers, instructors, and admins.

Stack: **Node.js + Express + TypeScript + MySQL 8.x + JWT**.

This is **Phase 1** of the full system. Phases 2–4 add the Vue mobile app, instructor/admin dashboards, and Capacitor Android wrap on top of this API.

---

## Prerequisites

- Node.js 20+
- MySQL 8.x running locally (or reachable via env)

## Setup

```bash
cd backend
npm install
copy .env.example .env       # PowerShell: cp .env.example .env
# Edit .env and set DB_PASSWORD, JWT_SECRET
```

## Initialize database

```bash
npm run db:migrate           # creates DB if missing, runs migrations
npm run db:seed              # populates skill levels, genres, demo users, exercises
```

To wipe and re-seed:

```bash
npm run db:reset
```

## Run the server

```bash
npm run dev                  # tsx watch, hot reload
# or
npm run build && npm start   # production
```

API is at `http://localhost:4000/api`.

## Demo credentials

All seeded accounts use password **`Harmonia123!`**.

| Role       | Email                       |
| ---------- | --------------------------- |
| admin      | `admin@harmonia.app`        |
| instructor | `maria@uc-banilad.edu`      |
| student    | `juan@student.uc.edu.ph`    |
| student    | `ana@student.uc.edu.ph`     |

## Endpoint map

### Public
- `GET  /api/health`
- `GET  /api/lookups/skill-levels`
- `GET  /api/lookups/genres`
- `POST /api/auth/register/student`
- `POST /api/auth/register/instructor`
- `POST /api/auth/login`

### Authenticated (Bearer token)
- `GET  /api/auth/me`
- `POST /api/auth/change-password`
- `PATCH /api/users/me/profile`
- `PUT   /api/users/me/vocal-profile`
- `GET   /api/exercises`  (filters: `category`, `difficulty`, `q`)
- `GET   /api/exercises/:id`
- `POST  /api/sessions/start`
- `POST  /api/sessions/:id/finish`
- `GET   /api/sessions/mine`
- `GET   /api/sessions/:id`
- `GET   /api/feedback/mine`
- `POST  /api/feedback/:id/read`
- `GET   /api/progress/summary`
- `POST  /api/progress/tracking`
- `GET   /api/notifications`
- `POST  /api/notifications/:id/read`
- `POST  /api/notifications/read-all`
- `GET   /api/goals/mine`
- `POST  /api/goals`
- `PATCH /api/goals/:id`
- `GET   /api/assignments/mine`         (student)

### Instructor + Admin
- `POST  /api/exercises`
- `PATCH /api/exercises/:id`
- `POST  /api/assignments`
- `GET   /api/assignments/issued`
- `GET   /api/progress/instructor/class-summary`

### Admin only
- `GET   /api/users`
- `PATCH /api/users/:userId/status`
- `GET   /api/users/instructors/pending`
- `POST  /api/users/:userId/verify`
- `DELETE /api/exercises/:id`           (deactivate)
- `GET   /api/admin/stats`

## Quick smoke test

```bash
curl http://localhost:4000/api/health

# Login as student
curl -X POST http://localhost:4000/api/auth/login -H "Content-Type: application/json" ^
  -d "{\"email\":\"juan@student.uc.edu.ph\",\"password\":\"Harmonia123!\"}"

# Use the returned token
curl http://localhost:4000/api/exercises -H "Authorization: Bearer <TOKEN>"
```

## Schema

See `src/db/migrations/001_init_schema.sql`. Tables match the spec's data dictionary
(Tables 1–12) with two additions: `progress_milestones` and `exercise_assignments`,
which are required by the storyboard flows.

## Project structure

```
backend/
  src/
    config/        env loading
    db/            pool, migrations, seeds
    middleware/    auth, validation, errors
    routes/        REST endpoints grouped by domain
    services/      business logic (feedback heuristic, etc.)
    utils/         http errors, jwt, async wrapper
    app.ts         express composition
    server.ts      bootstrap + graceful shutdown
```

## Next phases

- **Phase 2** – Vue 3 + Vite mobile app with real-time YIN pitch detection
- **Phase 3** – Instructor + admin dashboards, Capacitor Android wrap
- **Phase 4** – Audio upload, nightly analytics aggregation job
