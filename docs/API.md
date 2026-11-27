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
- `/api/v1/admin/ai` — AI provider/task/prompt configuration & usage logs
