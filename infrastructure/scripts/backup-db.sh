#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${1:-./backups}"
mkdir -p "$BACKUP_DIR"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
docker compose exec -T postgres pg_dump -U "${POSTGRES_USER:-luma}" "${POSTGRES_DB:-english_learning_ai}" | gzip > "$BACKUP_DIR/db_$TIMESTAMP.sql.gz"
echo "Backup saved to $BACKUP_DIR/db_$TIMESTAMP.sql.gz"
