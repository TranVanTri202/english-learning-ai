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
