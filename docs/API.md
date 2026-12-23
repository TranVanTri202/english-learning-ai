# API Specification — English Learning AI Platform

## 1. Conventions
- **Base Prefix**: `/api/v1`
- **Documentation**: Swagger/OpenAPI served at `/api/docs`
- **Validation**: Global validation using `zod` / DTOs with consistent error envelope:
  ```json
  {
    "statusCode": 400,
    "error": "Bad Request",
    "message": "Validation failed",
    "details": []
  }
  ```

## 2. Endpoint Groups
- `/api/v1/health` — Service & database health check (Phase 0)
- `/api/v1/auth` — Register, login, refresh, logout, CSRF
- `/api/v1/users` — Profile, preferences, goals
- `/api/v1/lessons` — CRUD, import URL/upload, status
- `/api/v1/media` — Authorized audio/video streaming with HTTP Range support
- `/api/v1/jobs` — Pipeline job status & retry failed stage
- `/api/v1/listening` — Exercises, deterministic answer checking, attempts
- `/api/v1/vocabulary` — Contextual lookup, personal collection CRUD, tags/notes
- `/api/v1/translation` — Translation exercises & AI evaluation
- `/api/v1/writing` — Writing exercises & AI feedback
- `/api/v1/review` — FSRS due queue & rating submission
- `/api/v1/progress` — Dashboard stats, streaks, mistake analytics
- `/api/v1/admin/ai` — AI provider/task/prompt configuration, usage logs & `$0` Cost Dashboard (`GET /admin/ai/cost-summary?days=7`)
- `/api/v1/coach` — Luma Coach v3.1 Mastery-Based Adaptive AI Tutor (Phase 2):
  - `GET /coach/profile`, `PUT /coach/profile` — Learner Coach mode (`GUIDED | FREE`), goal, target level, microphone preference (optimistic lock `version`)
  - `GET /coach/roadmap` — CEFR A1–A2 competency roadmap, Mastery Gate readiness, due review & mistake counts
  - `POST /coach/placement/start`, `POST /coach/placement/:examId/answer`, `POST /coach/placement/:examId/complete` — Adaptive placement staircase (supports Option A No-Mic `PARTIALLY_VERIFIED`)
  - `POST /coach/sessions/next`, `GET /coach/sessions/:sessionId` — Adaptive lesson creation (idempotent, strictly `PRACTICE` bank)
  - `POST /coach/sessions/:sessionId/hint` — Server-trust hint counter (tier 1..3) with optimistic lock
  - `POST /coach/sessions/:sessionId/submit` — Server-trust attempt grading, idempotency, Teaching Loop, transactional Mastery/FSRS/Mistake updates, graceful `COMPLETED_PENDING_GRADE` + `pg-boss` retry (`coach.grade.retry`)
  - `POST /coach/exams/start`, `POST /coach/exams/:examId/submit` — Strictly isolated `ASSESSMENT_EXAM` bank, enforces Mastery Gate `403` on `LEVEL_UP`, level promotion & remedial plan
  - `POST /coach/attempts/:attemptId/report`, `PATCH /coach/admin/reports/:attemptId` — 4-state question report workflow (`REPORTED → UNDER_REVIEW → CONFIRMED_INVALID | DISMISSED`) with automatic mastery recomputation
  - `GET /coach/mistakes`, `GET /coach/reviews/due` — Concept mistake bank & FSRS due review queue
  - `GET /coach/reports/graduation` — Stage Graduation Report (completion %, per-skill averages, verification status, recommended Specialized Tracks)
