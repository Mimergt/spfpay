#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/opt/spfpay"
DOMAIN="spfpay.epic.gt"

if [[ ! -d "$APP_DIR" ]]; then
  mkdir -p "$APP_DIR"
fi

cd "$APP_DIR"

if [[ ! -f ".env" ]]; then
  if [[ -f ".env.example" ]]; then
    cp .env.example .env
    DB_PASS="$(openssl rand -base64 24 | tr -d '\n')"
    sed -i.bak "s|POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$DB_PASS|" .env
    sed -i.bak "s|DATABASE_URL=.*|DATABASE_URL=postgresql://spfpay:$DB_PASS@db:5432/spfpay|" .env
    rm -f .env.bak
  else
    echo "Missing .env.example in $APP_DIR"
    exit 1
  fi
fi

if ! grep -q "$DOMAIN" Caddyfile; then
  echo "Caddyfile does not include $DOMAIN"
  exit 1
fi

docker compose build
docker compose up -d

docker compose ps
