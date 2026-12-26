# Production Deployment Guide

## 1. Pre-Launch Checklist

- [ ] Replace all fictional seed records (`[FICTIONAL]` / `[কাল্পনিক]`) with real, verified data.
- [ ] Have qualified legal counsel review and finalize `/legal/terms` and `/legal/privacy` and uncheck `isDraft` in Admin Panel → Site Content.
- [ ] Generate cryptographically strong secrets (`openssl rand -hex 32`) for `SESSION_SECRET`, `OTP_SECRET`, `IP_HASH_SALT`, and `CRON_SECRET`.
- [ ] Set `COOKIE_SECURE="true"` and serve exclusively over **HTTPS** (TLS 1.2+).
- [ ] Configure a real SMS gateway (`SMS_PROVIDER="http"`) and S3-compatible object storage (`STORAGE_PROVIDER="s3"` with separate public and private buckets, e.g., Cloudflare R2 or AWS S3).
- [ ] Configure `REDIS_URL` if running multiple application instances (replaces in-memory sliding-window rate limiter).

## 2. Database & Constraints

1. Provision PostgreSQL 16+ with `TZ=Asia/Dhaka` and daily automated provider snapshots.
2. Run migrations/push and **always apply the privacy `CHECK` constraint**:
   ```bash
   npx prisma db push
   npx tsx scripts/apply-constraints.ts
   ```
3. Verify the constraint exists:
   ```sql
   SELECT conname FROM pg_constraint WHERE conname = 'cases_sensitive_cannot_be_public';
   ```

## 3. Reverse Proxy & HTTPS (Caddy / Nginx)

Example `Caddyfile` (automatic Let's Encrypt HTTPS):
```caddy
advocates.example.bd {
  encode gzip zstd
  reverse_proxy 127.0.0.1:3000
  header {
    Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
  }
}
```

## 4. Headless Chromium for Bangla PDF Export

On Linux servers, install Chromium and Noto Sans Bengali system fonts:
```bash
sudo apt-get update
sudo apt-get install -y chromium fonts-noto-core
```
Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/usr/bin/chromium"` in `.env`.

## 5. Scheduled Jobs (Cron)

Run daily at **18:00 Asia/Dhaka** (`12:00 UTC`) for tomorrow's hearing reminders:
```cron
0 12 * * * curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://advocates.example.bd/api/cron/reminders
```

Run daily at **02:00 Asia/Dhaka** (`20:00 UTC`) for automated backups:
```cron
0 20 * * * cd /srv/bd-advocate-directory && npm run db:backup
```
Copy `backups/*.dump` off-site to encrypted object storage and **test restoration regularly**:
```bash
pg_restore --clean --no-owner -d "$DATABASE_URL" backups/bd_advocate_XXXX.dump
```
