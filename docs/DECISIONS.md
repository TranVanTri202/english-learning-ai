# Architectural Decision Records (ADRs)

## ADR-001: Modular Monolith with Separate Worker Process
- **Context**: Target VPS has 2 vCPU and 4 GB RAM with a ~120,000 VND/month budget.
- **Decision**: Use a single NestJS codebase (`apps/api`) compiled to both `dist/main.js` (HTTP API) and `dist/worker.js` (pg-boss background worker) backed by PostgreSQL instead of Redis/BullMQ or microservices.
- **Consequences**: Zero extra broker memory overhead; simple deployment; easy to scale later if needed.

## ADR-002: Local PostgreSQL Port 5435 for Dev Docker Compose
- **Context**: Host machine already has PostgreSQL instances bound to ports 5432, 5433, and 5434.
- **Decision**: Default `POSTGRES_PORT` in `.env.example` / `docker-compose.yml` to `5435` for local development while keeping container internal port `5432`.
- **Consequences**: Avoids port conflicts during local development without affecting production container networking.

## ADR-003: Luma AI Design System Adoption
- **Context**: User provided `luma_ai_english_learning_platform.tsx` as the UI reference.
- **Decision**: Adopt Luma AI's sage/mint + lavender + warm amber CSS token system, `Plus Jakarta Sans` + `Be Vietnam Pro` typography, and Vietnamese-first (`vi` default) bilingual shell in `apps/web`.
- **Consequences**: Cohesive, accessible UI that matches the user's approved prototype from Day 1.

## ADR-004: Quality-First Free AI Strategy & Fail-Closed `$0` Budget Guard
- **Context**: Luma AI targets sustainable operation with `AI_DAILY_PAID_BUDGET_USD=0` and `ALLOW_PAID_AI_FALLBACK=false` by default without compromising educational rigor.
- **Decision**: Enforce `AiModelPolicyGuard` (`apps/api/src/ai/ai-model-policy.ts`) fail-closed before every provider HTTP request (`OpenRouterLlmService`, `LiveCallService`, `DailyNewsService`, `GroqSttService`). Prioritize Deterministic Backend → Curated Bank → Validated Cache → Benchmarked Free Models (fixed Groq/OpenRouter free models rather than random routers for critical grading).
- **Consequences**: Zero accidental paid API spend even when `.env` or `AITaskConfig` is misconfigured; open items gracefully defer to `COMPLETED_PENDING_GRADE` when free quotas are exhausted without blocking learners.

## ADR-005: Luma Coach v3.1 Mastery-Based Adaptive Engine & A1–A2 Vertical Slice
- **Context**: Simple fixed daily checklists and manual level-ups create an illusion of competence and plateau learners.
- **Decision**: Separate Coach Studio (`GUIDED`) from Free Study (`FREE`), build a pure deterministic Policy Engine (`COACH_POLICY_V1.1.1`) backed by 14 Prisma models, key `CoachUserMastery` by canonical track-namespaced `competencyCode` (`cefr:*`), strictly isolate `PRACTICE` (289 items incl. verified Free Study reuse, ≥ 8 contexts/competency) from `ASSESSMENT_EXAM` (81 items with Form A/B retakes), and validate the full lifecycle on A1–A2 before expanding to B1–C2.
- **Consequences**: Prevents mastery farming, guarantees anti-exhaustion during LLM outages, and separates Learning Scope from Voice Speaking Verification Scope (`PARTIALLY_VERIFIED` Option A for learners without microphones).

## ADR-006: Luma Coach Phase 1 Free AI Model Routing & Isolated Staging Verification
- **Status**: Accepted (2026-12-23)
- **Context**: Needed empirical verification of free-tier LLMs (`$0` paid budget) on 64 independent CEFR cases + 3-pass Consistency SD (`temp=0.1`) and safe Prisma migration/seed verification without touching the production VPS database (`english_learning_ai`).
- **Decision**:
  1. Provisioned an isolated PostgreSQL staging database (`english_learning_ai_staging`) on the VPS for migration and idempotent seed verification.
  2. Upgraded the grading system prompt (`coach-bench-prompt-v1.1`) to include the 24-concept taxonomy glossary, explicit `passed >= 65` calibration, and STT homophone tolerance.
  3. Locked Phase 2 primary free-tier routing to `groq/openai/gpt-oss-120b` (Grading/Exam/Writing/Speaking Rubric: `conceptId=97.4%`, `SD=2.12`, `100%` JSON & Injection) and `groq/qwen/qwen3.8-27b` (Vietnamese Teaching Loop/Translation/Secondary Grader: `MAE=3.74`, `Pass/Fail=90.3%`, `conceptId=94.6%`, `SD=0.38`, `0%` hallucination).
  4. Restricted `groq/openai/gpt-oss-20b` to low-latency conversational roleplay / Live Call only (not qualified for rubric grading due to `73.7%` conceptId and `80%` injection defense) and demoted OpenRouter `:free` models to optional secondary fallback due to upstream HTTP 429 throttling.
- **Consequences**: Phase 1 passes 100% with `$0.000000` verified paid AI cost and zero risk to production data.
