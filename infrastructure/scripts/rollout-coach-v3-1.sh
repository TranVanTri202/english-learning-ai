#!/usr/bin/env bash
# Safe Production Rollout Script for Luma Coach v3.1 (Phases 0-5)
# Usage: DATABASE_URL="postgresql://..." ./infrastructure/scripts/rollout-coach-v3-1.sh
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL must be set explicitly before running rollout." >&2
  exit 1
fi

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
BACKUP_FILE="${BACKUP_DIR}/pre_coach_v3_1_${TIMESTAMP}.dump"

mkdir -p "${BACKUP_DIR}"

echo "[1/4] Creating PostgreSQL custom-format backup -> ${BACKUP_FILE} ..."
pg_dump --format=custom --no-owner --no-privileges --file="${BACKUP_FILE}" "${DATABASE_URL}"
ls -lh "${BACKUP_FILE}"

echo "[2/4] Applying additive Prisma migrations (prisma migrate deploy) ..."
(cd apps/api && pnpm exec prisma migrate deploy)

echo "[3/4] Seeding Luma Coach v3.1 full curriculum (A1-C2 + 4 Specialized Tracks, idempotent) ..."
(cd apps/api && pnpm exec tsx prisma/seed-coach-full.ts)

echo "[4/4] Verifying API health endpoint ..."
API_HEALTH_URL="${API_HEALTH_URL:-http://127.0.0.1:3001/api/v1/health}"
curl -fsS "${API_HEALTH_URL}" && echo ""
echo "Rollout complete! Backup retained at ${BACKUP_FILE}"
