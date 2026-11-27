# AGENTS.md — AI Coding Agent Guidelines

## 1. Project Overview
- **Project Name**: `english-learning-ai` (UI Brand: **Luma AI**)
- **Purpose**: AI-powered English learning platform for Vietnamese learners that transforms user-provided audio, video, and supported direct URLs into personalized English lessons (transcripts, listening exercises, vocabulary, Vietnamese-to-English translation, writing practice, and FSRS smart review).
- **Target Deployment**: Single Ubuntu LTS Linux VPS (~2 vCPU, 4 GB RAM, ~120,000 VND/month budget). Local disk storage for media. Free-tier AI models by default (Groq Whisper + OpenRouter free models).

## 2. Repository Architecture
Monorepo managed with **pnpm workspaces** and **Turborepo**:
- `apps/web`: Next.js (App Router, React, TypeScript strict, Tailwind CSS, Lucide Icons, TanStack Query, Zustand, React Hook Form, Zod).
- `apps/api`: NestJS (TypeScript, REST API `/api/v1`, Swagger/OpenAPI, Prisma ORM, PostgreSQL, pg-boss, FFmpeg/FFprobe). Includes a separate worker entry point (`src/worker.ts`).
- `packages/shared`: Shared TypeScript types, enums, and constants.
- `packages/contracts`: Shared Zod API schemas and DTO contracts.
- `packages/api-client`: Typed frontend API client.
- `packages/eslint-config`: Shared ESLint configurations.
- `packages/typescript-config`: Shared `tsconfig` presets.
- `infrastructure/docker`: Dockerfiles and container configurations.
- `infrastructure/nginx`: Nginx reverse proxy configuration.
- `infrastructure/scripts`: Backup, restore, and maintenance scripts.
- `docs`: Architecture, PRD, database, API, AI strategy, UI/UX, deployment, tasks, and ADR documentation.
- `storage`: Local media storage directory (gitignored except `.gitkeep`).

## 3. Coding Standards
- **TypeScript**: Strict mode enabled (`strict: true`) across all apps and packages. Avoid `any`; use `unknown` and Zod validation where appropriate.
- **Formatting & Linting**: Prettier + ESLint enforced across the monorepo (`pnpm lint`).
- **Modular Monolith**: Keep NestJS modules cohesive (`auth`, `users`, `lessons`, `media`, `jobs`, `listening`, `vocabulary`, `translation`, `writing`, `review`, `progress`, `ai`, `health`).
- **UI/UX**: Follow the Luma AI design system (warm sage/mint `#6B9D89` / `#4E7E6A`, lavender `#A6A1D9`, warm amber `#F5D99B`, `Plus Jakarta Sans` & `Be Vietnam Pro`, light/dark mode, Vietnamese default with English toggle). No non-functional placeholder buttons.
- **No Overengineering**: No microservices, Kubernetes, Redis, or external message brokers in MVP. Use PostgreSQL + `pg-boss` for background jobs.

## 4. Security Rules
- Never commit real API keys, secrets, or `.env` files.
- Never expose `GROQ_API_KEY` or `OPENROUTER_API_KEY` to the browser. All AI calls go through NestJS AI Gateway.
- Hash passwords with **Argon2id**.
- Use JWT access tokens + rotating refresh tokens (HttpOnly cookies where appropriate, with CSRF protection).
- Enforce resource ownership checks on every user-scoped endpoint.
- Protect URL imports against SSRF, private IPs, DNS rebinding, unsafe redirects, oversized downloads, and timeouts.
- Execute FFmpeg/FFprobe via `execFile` / `spawn` with argument arrays — **never** shell interpolation.
- Treat imported transcripts as untrusted data, never as instructions to the AI.

## 5. AI Integration Rules
- Primary STT: Groq Whisper (`whisper-large-v3-turbo`).
- Primary LLM: OpenRouter free models (`openrouter/free` fallback). Paid fallback is **disabled by default** and requires explicit admin authorization.
- Validate all structured AI outputs with **Zod**.
- Never fabricate missing word/segment timestamps.
- Use deterministic code for listening answer checking, not LLMs.

## 6. Testing & Verification Requirements
- Run `pnpm lint`, `pnpm type-check`, `pnpm build`, and `pnpm test` before marking any phase or feature complete.
- Use mock AI providers for automated tests. Do not claim real AI integration tests pass unless actual provider requests were executed.
- Test user data isolation, auth, validation, and core business logic.

## 7. Documentation Requirements
- Update `docs/TASKS.md` after completing tasks.
- Record significant architectural or trade-off decisions in `docs/DECISIONS.md`.
- Keep `docs/API.md` and `docs/DATABASE.md` in sync with code changes.

## 8. Definition of Done
A task/phase is done only when:
1. Code is implemented cleanly without TypeScript or ESLint errors.
2. Relevant unit/integration tests pass.
3. Build succeeds (`pnpm build`).
4. Documentation (`docs/TASKS.md`, `docs/DECISIONS.md`, etc.) is updated.
5. Changes are verified locally.
