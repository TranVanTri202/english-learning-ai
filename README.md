# English Learning AI Platform (Luma AI)

An AI-powered English learning platform designed for Vietnamese learners. Transform MP3/MP4 files and supported direct media URLs into interactive lessons with word-level transcripts, listening exercises, contextual vocabulary, Vietnamese-to-English translation practice, writing feedback, and FSRS spaced repetition.

## Tech Stack

- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide Icons, TanStack Query, Zustand, React Hook Form, Zod
- **Backend**: NestJS, TypeScript, Prisma ORM, PostgreSQL, pg-boss, FFmpeg/FFprobe, Swagger/OpenAPI
- **AI Gateway**: Groq Whisper (STT) + OpenRouter Free Models (LLM)
- **Monorepo**: pnpm workspaces + Turborepo
- **Infrastructure**: Docker Compose, Nginx, Ubuntu LTS

## Monorepo Structure

```text
├── apps/
│   ├── web/              # Next.js frontend
│   └── api/              # NestJS backend + worker
├── packages/
│   ├── shared/           # Shared types, enums, constants
│   ├── contracts/        # Shared Zod schemas & API contracts
│   ├── api-client/       # Typed frontend API client
│   ├── eslint-config/    # Shared ESLint config
│   └── typescript-config/# Shared TypeScript config
├── infrastructure/
│   ├── docker/           # Dockerfiles
│   ├── nginx/            # Nginx reverse proxy config
│   └── scripts/          # Backup & restore scripts
├── docs/                 # Project documentation
└── storage/              # Local media storage (gitignored)
```

## Quick Start (Local Development)

### Prerequisites
- Node.js >= 20 LTS (tested on v24)
- pnpm >= 9
- Docker & Docker Compose
- FFmpeg & FFprobe (for media processing in Phase 2+)

### 1. Environment Setup
```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

### 2. Install Dependencies
```bash
pnpm install
```

### 3. Start PostgreSQL
```bash
docker compose up -d postgres
```

### 4. Setup Database
```bash
pnpm --filter @english-learning/api prisma:generate
pnpm --filter @english-learning/api prisma:migrate
```

### 5. Run Development Servers
```bash
pnpm dev
```
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/api/v1
- Health Check: http://localhost:3001/api/v1/health
- Swagger Docs: http://localhost:3001/api/docs

## Scripts

- `pnpm dev` — Run all apps in development mode
- `pnpm build` — Build all packages and apps
- `pnpm lint` — Lint all workspaces
- `pnpm type-check` — Type-check all workspaces
- `pnpm test` — Run unit tests across workspaces

## Documentation

See [`docs/`](./docs) for full specifications:
- [PRD](./docs/PRD.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Database](./docs/DATABASE.md)
- [API](./docs/API.md)
- [AI Strategy](./docs/AI_STRATEGY.md)
- [UI/UX](./docs/UI_UX.md)
- [Deployment](./docs/DEPLOYMENT.md)
- [Tasks](./docs/TASKS.md)
- [Decisions](./docs/DECISIONS.md)
