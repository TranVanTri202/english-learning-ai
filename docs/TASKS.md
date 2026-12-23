# Implementation Tasks — English Learning AI Platform

## Phase 0 — Foundation
- [x] Inspect workspace and UI prototype (`luma_ai_english_learning_platform.tsx`)
- [x] Create project documentation (`AGENTS.md`, `README.md`, `docs/*`)
- [x] Initialize pnpm + Turborepo monorepo & shared packages (`shared`, `contracts`, `api-client`, `eslint-config`, `typescript-config`)
- [x] Initialize NestJS backend (`apps/api`) with `/api/v1/health`, Swagger `/api/docs`, and worker entry point (`src/worker.ts`)
- [x] Configure PostgreSQL + Prisma (`apps/api/prisma/schema.prisma`) and run initial migration
- [x] Initialize Next.js frontend (`apps/web`) with Luma AI dashboard layout, VI/EN toggle, and Light/Dark mode
- [x] Configure Docker Compose (`docker-compose.yml`), Dockerfiles (`infrastructure/docker/`), Nginx (`infrastructure/nginx/`), and `.env.example` files
- [x] Execute lint, type-check, build, and initial unit/integration tests
- [x] Verify local startup (`postgres`, `api`, `web`)

## Phase 1 — Core Application
- [x] Authentication (register, login, logout, refresh token rotation, Argon2id, CSRF)
- [x] User profile & preferences API + Settings UI integration
- [x] Lesson management CRUD & storage service
- [x] Background job infrastructure (`pg-boss`)

## Phase 2 — Media & AI Pipeline
- [x] MP3/MP4 upload & SSRF-safe direct URL import
- [x] FFprobe/FFmpeg extraction & normalization
- [x] Groq Whisper transcription & OpenRouter free model integration
- [x] Resumable lesson generation pipeline & progress polling UI

## Phase 3 — Listening
- [x] Audio player + WaveSurfer.js + interactive transcript
- [x] Fill-in-the-blank & Dictation exercises + deterministic answer checker

## Phase 4 — Vocabulary & Smart Review
- [x] Contextual vocabulary lookup & personal collection
- [x] FSRS spaced repetition & Flashcard review

## Phase 5 — Translation & Writing
- [x] Vietnamese-to-English translation exercises & AI evaluation
- [x] Writing practice & recurring mistake tracking

## Phase 6 — Progress & Admin AI
- [x] Real analytics dashboard & progress filters
- [x] AI Task/Prompt Admin configuration panel

## Phase 7 — Production Readiness
- [x] Security hardening (Helmet, Throttler rate-limiting, SSRF, Argon2id, CSRF)
- [x] Production Docker images, Nginx reverse proxy, backup/restore/cleanup scripts, CI workflow
- [ ] Playwright browser E2E tests (deferred; unit/integration suites pass)

## Luma Coach v3.1 — Mastery-Based Adaptive AI Tutor (Vertical Slice A1–A2)
- [x] **Phase 0**: Policy Engine v1.1.1 (`coach-policy.config`, `mastery-engine`, `adaptive-placement`, `adaptive-selector`, `curriculum-dag`, `teaching-loop-and-validator`) + `$0` `AiModelPolicyGuard` + 28 unit/regression tests
- [x] **Phase 1 (Code, Curriculum, Banks, Schema & Seed)**: 24 Concepts + 26 Competencies (18 chủ điểm CEFR A1–A2), 289 Practice Items (≥ 8 ngữ cảnh/năng lực gồm 158 Core + 131 Free Study Reuse), 81 Assessment Items (Form A+B Retake + Placement `PRE_A1→B2`), 6 Blueprints + 3 Rubrics, 14 Prisma models + SQL migration thuần bổ sung + seed idempotent + 64 mẫu Benchmark độc lập
- [x] **Phase 1 (Final Ops Gate)**: Đã chạy `prisma migrate deploy` (14 bảng `Coach*`, 19 FKs, 53 indexes) + seed 2 lần idempotent trên PostgreSQL staging tách biệt (`english_learning_ai_staging`) & hoàn tất Live Benchmark `v1.1` miễn phí (`$0.000000`, 3-pass SD): `groq/openai/gpt-oss-120b` (`QUALIFIED`, `conceptId=97.4%`, `SD=2.12`) và `groq/qwen/qwen3.8-27b` (`QUALIFIED`, `MAE=3.74`, `conceptId=94.6%`, `SD=0.38`)
- [x] **Phase 2**: Backend `CoachModule` (`/api/v1/coach/*`), Zod contracts & typed `api-client`, Server-Trust hints/attempts, Idempotency, optimistic locking, Mastery Gate `403`, `pg-boss` retry queue (`coach.grade.retry`) cho `COMPLETED_PENDING_GRADE`, 4-state report workflow + recomputation, Integration Tests (`16/16` suites, `80/80` tests PASS)
- [x] **Phase 3**: Coach Studio UI (`coach-studio-screen`, `coach-placement-view`, `coach-session-player`, `coach-exam-room`) tích hợp vào `DashboardShell` kèm công tắc `COACH_V3_ENABLED` / Free Study, Onboarding & Adaptive Placement (Option A No-Mic), Roadmap & Mastery Hub, 3-tier Server-Trust Hints, Teaching Loop, 4-state Report, `COMPLETED_PENDING_GRADE` recovery, Phòng thi Level-Up/Remedial (`tsc` & `next build` PASS)
- [x] **Phase 4**: Mở rộng giáo trình B1–C2 (`cefr-core v1.1.0`: +16 Concepts, +20 Competencies, +40 Practice, +20 Assessment, kế thừa 100% Mastery A1–A2) & 4 Specialized Tracks (`spec-toeic`, `spec-workplace`, `spec-communication`, `spec-academic`) + `seed-coach-full.ts` + Weekly Check & Stage Graduation Report (`GET /coach/reports/graduation`) + UI Track Switcher & Tests PASS
- [x] **Phase 5**: Production Hardening, Admin AI Cost Dashboard (`GET /api/v1/admin/ai/cost-summary` từ `AIRequestLog.estimatedCostUsd`), đồng bộ `docs/API.md` & `docs/DATABASE.md`, script rollout an toàn có `pg_dump` (`infrastructure/scripts/rollout-coach-v3-1.sh`), xác minh full seed A1–C2 + 4 Specialized Tracks trên PostgreSQL staging (`18/18` suites, `86/86` tests PASS)
