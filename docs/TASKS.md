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
