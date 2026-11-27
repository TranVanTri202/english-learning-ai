# System Architecture — English Learning AI Platform

## 1. Architectural Style
**Modular Monolith** inside a **pnpm + Turborepo** monorepo, with a separate background worker entry point for media processing and AI jobs.

## 2. High-Level Components
- **Reverse Proxy (`nginx`)**: Terminates HTTPS (Let's Encrypt), routes `/` to `web`, `/api` to `api`, and supports HTTP Range requests for authorized media streaming.
- **Frontend (`apps/web`)**: Next.js App Router, React, TypeScript strict, Tailwind CSS, TanStack Query, Zustand, React Hook Form + Zod.
- **Backend API (`apps/api`)**: NestJS REST API under `/api/v1`, Swagger/OpenAPI at `/api/docs`, Prisma ORM, Argon2id + JWT auth, centralized AI Gateway.
- **Background Worker (`apps/api/src/worker.ts`)**: Separate NestJS standalone application context consuming `pg-boss` queues from PostgreSQL (concurrency = 1 by default for 4 GB RAM VPS safety).
- **Database (`postgres`)**: PostgreSQL 16 storing relational data and `pg-boss` job tables.
- **Storage (`storage/`)**: Local filesystem volume for normalized audio, optional retained video, and temporary processing chunks.

## 3. Monorepo Packages
- `packages/shared`: Enums, constants, shared domain types.
- `packages/contracts`: Zod schemas for API requests/responses and AI structured outputs.
- `packages/api-client`: Typed HTTP client shared by frontend.
- `packages/eslint-config`: Shared ESLint rules.
- `packages/typescript-config`: Shared `tsconfig.json` bases.

## 4. Security Boundaries
- All AI provider keys (`GROQ_API_KEY`, `OPENROUTER_API_KEY`) reside exclusively in `apps/api` / `worker`.
- FFmpeg/FFprobe invoked via `execFile` with explicit argument arrays (no shell).
- URL imports validated against private IP ranges, DNS rebinding, unsafe redirects, and size/timeout limits.
- Media files served only after ownership authorization.
