---
name: run-local-dev
description: >-
  Start the local development environment for english-learning-ai (Luma AI) by
  opening the SSH tunnel to VPS PostgreSQL on port 5435 and launching the NestJS
  API (:3001) and Next.js Web (:3000) servers. Use whenever the user asks to run,
  start, boot, or test the project locally.
---

# Run Local Dev Environment (english-learning-ai)

This workspace connects to PostgreSQL hosted on a remote VPS via an SSH tunnel
instead of a local Docker/Postgres service.

## Prerequisites

- Node.js & pnpm path: `/home/tritv@innocom.vn/.nvm/versions/node/v22.23.5/bin`
- VPS SSH access: `root@103.77.209.159` (passwordless SSH key already configured)

## Steps

### 1. Open SSH Tunnel to VPS PostgreSQL (Background Daemon)

First check if `127.0.0.1:5435` is already listening. If not, start the SSH tunnel
as a background daemon (`IsDaemon: true`):

```bash
ssh -o BatchMode=yes -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=3 -N -L 5435:127.0.0.1:5432 root@103.77.209.159
```

Verify `127.0.0.1:5435` accepts TCP connections before starting the API.

### 2. Start API (`:3001`) and Web (`:3000`) Dev Servers (Background Daemons)

Prepend the NVM Node v22 bin directory to `PATH` and launch both servers as
background daemons (`IsDaemon: true`):

```bash
export PATH="/home/tritv@innocom.vn/.nvm/versions/node/v22.23.5/bin:$PATH" && pnpm --filter @english-learning/api dev
```

```bash
export PATH="/home/tritv@innocom.vn/.nvm/versions/node/v22.23.5/bin:$PATH" && pnpm --filter @english-learning/web dev
```

(Optional: if background media/AI jobs are needed during testing, also start the
worker with `pnpm --filter @english-learning/api dev:worker`.)

### 3. Verify Services

Confirm both endpoints respond:

- API Health: `curl -sS http://127.0.0.1:3001/api/v1/health` (expect HTTP `200` and `"status":"ok"`)
- Swagger Docs: `http://localhost:3001/api/docs`
- Web UI: `curl -sS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3000` (expect HTTP `200` / `307`)
