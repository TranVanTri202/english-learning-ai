# Deployment Guide — Single Ubuntu LTS VPS

## 1. Target Environment
- Ubuntu 24.04 LTS, ~2 vCPU, 4 GB RAM.
- Public ports: `80` (HTTP redirect) and `443` (HTTPS Let's Encrypt) via Nginx.
- Internal services: `web` (Next.js standalone), `api` (NestJS), `worker` (NestJS pg-boss worker, concurrency = 1), `postgres` (PostgreSQL 16).

## 2. Docker Compose Services
- `nginx`: Reverse proxy (`/api` → `api:3001`, `/` → `web:3000`).
- `web`: Multi-stage Next.js standalone image.
- `api`: Multi-stage NestJS API image.
- `worker`: Same NestJS image running `node dist/worker.js` with `WORKER_CONCURRENCY=1`.
- `postgres`: `postgres:16-alpine` with persistent volume `pgdata`.

## 3. Backups & Maintenance
- `infrastructure/scripts/backup-db.sh`: `pg_dump` compressed daily backups.
- `infrastructure/scripts/cleanup-tmp.sh`: Clean stale temporary media chunks.
