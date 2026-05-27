# Harmonia

> Mobile application for student singers to improve pitch, tone, and performance skills.

A full-stack vocal training platform: real-time pitch detection, structured exercises, AI-style feedback, progress tracking, instructor classroom tools, and admin moderation.

## Architecture

```
┌───────────────────────────────────────────────┐
│  Vue 3 + Vite + Naive UI + Tailwind           │
│  (web + Capacitor → Android in Phase 3)       │
│  - Real-time pitch via Web Audio API + YIN    │
└──────────────────────┬────────────────────────┘
                       │ HTTPS + JWT
┌──────────────────────▼────────────────────────┐
│  Node.js + Express + TypeScript                │
│  - JWT auth, RBAC (student/instructor/admin)   │
│  - 32 REST endpoints                           │
│  - Heuristic feedback engine                   │
└──────────────────────┬────────────────────────┘
                       │
┌──────────────────────▼────────────────────────┐
│  MariaDB 11.4 (MySQL-compatible) — 14 tables  │
│  Bundled in .mariadb/ for zero-install dev    │
└───────────────────────────────────────────────┘
```

## Project layout

```
C:\Harmonia2\
├── backend\          Node.js + Express + TS REST API
├── app\              Vue 3 + Vite mobile-first PWA
├── .mariadb\         Bundled MariaDB 11.4 server (dev only)
└── README.md         (this file)
```

## Prerequisites

- **Node.js 20+** (installed at `C:\Program Files\nodejs`)
- **MariaDB 11.4** — bundled at `C:\Harmonia2\.mariadb` (no system install needed)

## Quick start (after fresh clone)

### 1. Start the database

```powershell
cd C:\Harmonia2
& ".\.mariadb\bin\mysqld.exe" --datadir=".\.mariadb\data" --port=3306 --bind-address=127.0.0.1
```

Keep that window open. (For convenience, run as a background process.)

### 2. Start the backend

```powershell
cd C:\Harmonia2\backend
npm install                # first time only
npm run db:migrate         # first time only
npm run db:seed            # first time only
npm run dev
```

API runs at `http://localhost:4000`.

### 3. Start the mobile app

```powershell
cd C:\Harmonia2\app
npm install                # first time only
npm run dev
```

App runs at `http://localhost:5173`. Open it in Chrome and resize to mobile width (e.g., DevTools → iPhone 14).

### 4. Sign in

All seeded accounts use password `Harmonia123!`:

| Role       | Email                       |
| ---------- | --------------------------- |
| admin      | `admin@harmonia.app`        |
| instructor | `maria@uc-banilad.edu`      |
| student    | `juan@student.uc.edu.ph`    |
| student    | `ana@student.uc.edu.ph`     |

Or use the **Demo accounts** quick-fill buttons on the login screen.

## What works today (Phases 1, 2 & 3)

**Backend**
- All 12 spec tables + 2 helper tables (`progress_milestones`, `exercise_assignments`)
- JWT auth with bcrypt
- Role-based access for student/instructor/admin
- 32 REST endpoints (auth, users, exercises, sessions, metrics, feedback, progress, goals, notifications, assignments, lookups, admin stats)
- Heuristic feedback engine
- Transactional session-finish flow (metrics + feedback + history + notification in one tx)

**Student mobile app**
- Auth: login + student registration + instructor application
- Dashboard with streak, avg score, recent sessions
- **Live practice** with real-time YIN pitch detection, note display, cents deviation, color-coded tuning bands
- Exercises library with category + difficulty filters + search
- Exercise detail + structured start
- Session result page with score ring + metric breakdown + auto-feedback
- Progress page with trend chart + milestones + history
- Feedback history
- Notifications with read tracking
- Profile with vocal profile + sign out

**Instructor app** (role-routed at `/instructor`)
- Dashboard with class average, top performers, recently active
- Roster with search + sort by score / recent / name
- Assignments page with create modal (pick student + exercise + due date)
- Student receives a notification on each new assignment

**Admin app** (role-routed at `/admin`)
- System overview with health indicator + 6 KPI cards
- Pending instructor verification (approve / reject with confirmation dialog)
- User management (filter by role + status, suspend / reactivate / delete)
- Exercise library (create with form, soft-delete to deactivate)

**Android build** (`app/android/`)
- Capacitor 6 wrapped Android Studio project
- Microphone permission declared in `AndroidManifest.xml`
- Build instructions in `app/ANDROID.md`
- `npm run android:sync` rebuilds web + copies to native
- `npm run android:open` opens Android Studio

## What's pending (Phase 4)

- Audio upload to object storage
- Nightly analytics aggregation job  
- Push notifications via FCM

## License

MIT
