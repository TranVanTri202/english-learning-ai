#!/usr/bin/env bash
set -euo pipefail

# One-command VPS deploy script for Luma AI (Ubuntu 22.04 / 24.04)
# Usage:
#   sudo bash infrastructure/scripts/deploy-vps.sh [DOMAIN_OR_IP]
# Example:
#   sudo bash infrastructure/scripts/deploy-vps.sh 103.77.209.159
#   sudo bash infrastructure/scripts/deploy-vps.sh luma.example.com

if [ "${EUID:-$(id -u)}" -ne 0 ]; then
  echo "Please run as root (e.g. sudo bash infrastructure/scripts/deploy-vps.sh)"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"
APP_USER="${APP_USER:-luma}"
PUBLIC_HOST="${1:-$(curl -4 -sS --max-time 5 https://ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')}"

echo "==> Deploying Luma AI from: $APP_DIR"
echo "==> Public host: $PUBLIC_HOST (running as non-root user: $APP_USER)"

# 1. System packages
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl ca-certificates gnupg git libatomic1 ffmpeg nginx postgresql ufw fail2ban

# 2. Node.js 22 + pnpm + PM2 (if missing)
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -qq nodejs
fi
if ! command -v pnpm >/dev/null 2>&1; then
  npm install -g pnpm
fi
if ! command -v pm2 >/dev/null 2>&1; then
  npm install -g pm2
fi

# 3. Firewall & Fail2ban
ufw allow 22/tcp >/dev/null 2>&1 || true
ufw allow 80/tcp >/dev/null 2>&1 || true
ufw allow 443/tcp >/dev/null 2>&1 || true
ufw --force enable >/dev/null 2>&1 || true
systemctl enable --now fail2ban postgresql nginx

# 4. Non-root application user
if ! id -u "$APP_USER" >/dev/null 2>&1; then
  useradd -m -s /bin/bash "$APP_USER"
fi
mkdir -p "$APP_DIR/storage"
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

# 5. Bootstrap env files if missing (never overwrites existing secrets)
if [ ! -f "$APP_DIR/apps/api/.env" ]; then
  DB_PASS="$(openssl rand -hex 16)"
  JWT_ACCESS="$(openssl rand -hex 32)"
  JWT_REFRESH="$(openssl rand -hex 32)"

  sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='luma'" | grep -q 1 || \
    sudo -u postgres psql -c "CREATE USER luma WITH PASSWORD '$DB_PASS';"
  sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='english_learning_ai'" | grep -q 1 || \
    sudo -u postgres psql -c "CREATE DATABASE english_learning_ai OWNER luma;"

  cat > "$APP_DIR/apps/api/.env" <<EOF
DATABASE_URL=postgresql://luma:${DB_PASS}@127.0.0.1:5432/english_learning_ai?schema=public
API_PORT=3001
CORS_ORIGIN=http://${PUBLIC_HOST}
JWT_ACCESS_SECRET=${JWT_ACCESS}
JWT_REFRESH_SECRET=${JWT_REFRESH}
GROQ_API_KEY=
OPENROUTER_API_KEY=
OPENROUTER_MODEL=google/gemini-2.5-flash-lite
ALLOW_PAID_AI_FALLBACK=false
STORAGE_ROOT=${APP_DIR}/storage
MAX_UPLOAD_MB=100
MAX_MEDIA_DURATION_SECONDS=1800
WORKER_CONCURRENCY=1
GOOGLE_CLIENT_ID=
EOF
  cp "$APP_DIR/apps/api/.env" "$APP_DIR/.env"
  chown "$APP_USER:$APP_USER" "$APP_DIR/apps/api/.env" "$APP_DIR/.env"
  chmod 600 "$APP_DIR/apps/api/.env" "$APP_DIR/.env"
  echo "==> Created starter apps/api/.env (remember to add GROQ_API_KEY and OPENROUTER_API_KEY)"
fi

if [ ! -f "$APP_DIR/apps/web/.env.local" ]; then
  cat > "$APP_DIR/apps/web/.env.local" <<EOF
NEXT_PUBLIC_API_URL=http://${PUBLIC_HOST}/api/v1
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
EOF
  chown "$APP_USER:$APP_USER" "$APP_DIR/apps/web/.env.local"
  chmod 600 "$APP_DIR/apps/web/.env.local"
fi

# 6. Install dependencies, sync DB schema, and build as non-root user
su - "$APP_USER" -c "
  set -e
  cd '$APP_DIR'
  export NODE_OPTIONS='--max-old-space-size=2048'
  pnpm install --frozen-lockfile
  pnpm --filter @english-learning/api exec prisma generate
  pnpm --filter @english-learning/api exec prisma db push --skip-generate
  pnpm build
"

# 7. Start/reload PM2 apps under non-root user
su - "$APP_USER" -c "
  set -e
  cd '$APP_DIR'
  pm2 startOrReload ecosystem.config.cjs --update-env
  pm2 save
"
env PATH="$PATH:/usr/bin" pm2 startup systemd -u "$APP_USER" --hp "/home/$APP_USER" >/dev/null 2>&1 || true

# 8. Configure Nginx reverse proxy
cat > /etc/nginx/sites-available/luma-ai <<EOF
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name ${PUBLIC_HOST} _;

    client_max_body_size 110M;

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location /api/ {
        proxy_pass http://127.0.0.1:3001/api/;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 180s;
        proxy_send_timeout 180s;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/luma-ai /etc/nginx/sites-enabled/luma-ai
nginx -t
systemctl reload nginx

echo ""
echo "==> Deploy complete!"
echo "    Web:    http://${PUBLIC_HOST}"
echo "    Health: http://${PUBLIC_HOST}/api/v1/health"
echo "    PM2:    su - ${APP_USER} -c 'pm2 list'"
