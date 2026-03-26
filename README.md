# SPFPay Minimal Stack

Minimal deployment stack for initial testing:

- `app`: Node.js Express backend
- `db`: PostgreSQL 16
- `caddy`: reverse proxy with automatic HTTPS

## Domain

This stack is configured for `spfpay.epic.gt`.

## Local structure

- `docker-compose.yml`
- `Caddyfile`
- `.env.example`
- `app/`
- `scripts/deploy.sh`

## Deploy on VPS

1. Clone repo on VPS to `/opt/spfpay`.
2. Copy env template and set secure password:

```bash
cp .env.example .env
DB_PASS="$(openssl rand -base64 24 | tr -d '\n')"
sed -i.bak "s|POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$DB_PASS|" .env
sed -i.bak "s|DATABASE_URL=.*|DATABASE_URL=postgresql://spfpay:$DB_PASS@db:5432/spfpay|" .env
rm -f .env.bak
```

3. Start services:

```bash
docker compose build
docker compose up -d
docker compose ps
```

4. Check health:

```bash
curl -sS https://spfpay.epic.gt/health
```

## Notes

- Cloudflare must stay as `DNS only` for TLS issuance with this setup.
- Keep `.env` out of git.
