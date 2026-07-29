# Profile DB + Vercel + LIFF — runbook (nihonpractice)

## Database user (Step 2)

Profile Service schema is **Postgres** (`gen_random_uuid`, `citext`, `JSONB`).  
Prefer **Neon free** (works with Vercel). Shared MySQL hosts won’t match this schema.

### If Neon

1. Create project → copy connection string  
2. DB user can be the default `neondb_owner` **or** create role `authapp`  
3. Apply schema:

```bash
# from monorepo
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile

# paste your Neon URL (do not commit)
export DATABASE_URL='postgresql://USER:PASSWORD@HOST/DB?sslmode=require'

psql "$DATABASE_URL" -f schema/001_init.sql
```

### If host forces username prefix (`osakuqbj_`, 38 char max)

Use: `osakuqbj_authapp` (prefix + `authapp`).  
Only use that host if it is **Postgres**. If it is MySQL only → use Neon instead.

Connection string shape:

```text
postgresql://osakuqbj_authapp:YOUR_PASSWORD@HOST:5432/osakuqbj_authapp?sslmode=require
```

---

## Vercel env — project `nihonpractice` (app)

In your terminal (already `vercel login`):

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/nihongo

vercel link --yes --project nihonpractice
# if project name differs, pick nihonpractice-z5ms from the list

# Production + Preview (run each; paste value when prompted — never paste secrets in chat)
vercel env add PROFILE_SERVICE_URL production
vercel env add PROFILE_SERVICE_URL preview
# value: https://<profile-service>.vercel.app   (no trailing slash)

vercel env add PROFILE_SERVICE_TOKEN production
vercel env add PROFILE_SERVICE_TOKEN preview
# value: long random string (openssl rand -hex 32)

vercel env add LINE_CHANNEL_ID production
# 2010571572

vercel env add LINE_CHANNEL_SECRET production
# rotated Login channel secret

vercel env add LINE_MESSAGING_CHANNEL_SECRET production
# rotated Messaging channel secret

vercel env add LINE_REDIRECT_URI production
# https://nihonpractice-z5ms.vercel.app/api/auth/line/callback

vercel env add NEXT_PUBLIC_LIFF_ID production
vercel env add NEXT_PUBLIC_LIFF_ID preview
# 2010571572-kPBeDcIs

vercel env add NEXT_PUBLIC_LINE_LIFF_ID production
# same 2010571572-kPBeDcIs
```

Generate token:

```bash
openssl rand -hex 32
```

---

## Deploy Profile Service

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile

vercel link --yes --project profile-service

vercel env add DATABASE_URL production
vercel env add DATABASE_URL preview
# Neon / Postgres URL

vercel env add PROFILE_SERVICE_TOKEN production
vercel env add PROFILE_SERVICE_TOKEN preview
# SAME token as nihonpractice

vercel --prod
# copy URL → set as PROFILE_SERVICE_URL on nihonpractice
curl -s https://<profile-url>/health
```

---

## Redeploy nihongo

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/nihongo
vercel --prod
curl -s https://nihonpractice-z5ms.vercel.app/api/smoke
```

---

## LIFF endpoint (works on your machine)

```bash
liff-cli channel use 2010571572
liff-cli app update \
  --liff-id 2010571572-kPBeDcIs \
  --endpoint-url "https://nihonpractice-z5ms.vercel.app"
liff-cli app list
```

Then open: https://liff.line.me/2010571572-kPBeDcIs

---

## Checklist

- [ ] Postgres user (`authapp` / `osakuqbj_authapp` / Neon) + `001_init.sql`
- [ ] Profile Service deployed + `/health` OK
- [ ] `PROFILE_SERVICE_URL` + token on nihonpractice
- [ ] `LINE_CHANNEL_*` + `NEXT_PUBLIC_LIFF_ID=2010571572-kPBeDcIs`
- [ ] `vercel --prod` nihongo
- [ ] `liff-cli app update` endpoint URL
