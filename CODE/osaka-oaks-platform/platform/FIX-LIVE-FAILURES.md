# Fix live failures (Profile + Nihongo)

## What’s broken (from live output)

| Symptom | Cause |
|---------|--------|
| `profile-eight-mocha.vercel.app/health` → `FUNCTION_INVOCATION_FAILED` | Old `builds` + ESM entry crashed the serverless function |
| `nihongo-eosin.vercel.app/api/smoke` → `PROFILE_SERVICE_URL unset` | Env set, but smoke only read `PROFILE_SERVICE_URL` (now also checks `NEXT_PUBLIC_…`) |
| `vercel --prod` from nihongo → `No Next.js` / SIGKILL | Monorepo `cd ../.. && pnpm --filter …` with Root Directory `.` |

Nihongo **homepage is OK** (HTTP 200).

## Local fixes already applied

1. `services/profile/api/index.ts` — `/health` responds before Hono boots; lazy Hono for `/v1/*`
2. `services/profile/vercel.json` — modern rewrites (no legacy `builds`)
3. `services/profile/package.json` — removed `"type":"module"`; pin Node `20.x`
4. `apps/nihongo/vercel.json` — `npm install` + `next build` (no monorepo filter)
5. `apps/nihongo/app/api/smoke/route.ts` — falls back to `NEXT_PUBLIC_PROFILE_SERVICE_URL`

## Deploy commands (run in your terminal)

```bash
# 1) Profile
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile
npm install
vercel --prod --yes
curl -sS https://profile-eight-mocha.vercel.app/health

# 2) Nihongo (from app dir — do NOT nest cd apps/nihongo again)
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/nihongo
# env already exists — update only if needed:
# echo 'https://profile-eight-mocha.vercel.app' | vercel env add PROFILE_SERVICE_URL production --force
vercel --prod --yes
curl -sS https://nihongo-eosin.vercel.app/api/smoke
```

If nihongo still says “No Next.js”, use the portable vendored deploy from earlier, or set Vercel Root Directory to the folder that contains this `package.json`.
