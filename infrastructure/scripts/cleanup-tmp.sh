#!/usr/bin/env bash
set -euo pipefail

STORAGE_DIR="${1:-./storage}"
find "$STORAGE_DIR" -type d -name "tmp" -mtime +1 -exec rm -rf {} +
echo "Cleaned stale temporary media directories in $STORAGE_DIR"
