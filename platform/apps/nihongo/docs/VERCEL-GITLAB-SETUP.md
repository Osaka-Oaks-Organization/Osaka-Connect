# Vercel + GitLab — Nihongo

## Status

- **Live:** https://nihongo-eosin.vercel.app (home/dictionary **200**)
- `/api/smoke` returns 500 until `PROFILE_SERVICE_URL` is set in Vercel env
- **Git connect blocked on Hobby:** private GitLab *group* / GitHub *org* repos need **Vercel Pro** (409)
- Workaround: CLI deploys from `apps/nihongo` (vendored `@platform/*`)

## Path reality (important)

| Remote | Repo | Nihongo Root Directory in Vercel |
|--------|------|----------------------------------|
| **GitLab** `origin` | `osaka-oaks-team/osaka-oaks-platform` | `platform/apps/nihongo` |
| **GitHub** `github` | `Osaka-Oaks-Organization/Osaka-Connect` | `CODE/osaka-oaks-platform/platform/apps/nihongo` |

Current Next app you develop locally:

`CODE/CODE/osaka-oaks-platform/platform/apps/nihongo`

GitLab `master` still has an older `platform/apps/nihongo`. Push/sync that tree before GitLab auto-deploys match local.

---

## 1) Dashboard (required for Root Directory)

1. Open https://vercel.com/jorelfujis-projects/nihongo/settings/git  
2. **Connect Git Repository** → **GitLab** → authorize → pick `osaka-oaks-team/osaka-oaks-platform`  
3. Settings → General → **Root Directory** = `platform/apps/nihongo`  
4. Framework = Next.js  
5. Install = `cd ../.. && pnpm install --frozen-lockfile=false`  
6. Build = `cd ../.. && pnpm --filter @platform/nihongo build`  
7. Save → Deployments → Redeploy  

---

## 2) CLI

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/nihongo

vercel whoami
vercel link --yes --project nihongo --scope jorelfujis-projects

# Connect GitLab remote to this Vercel project
vercel git connect git@gitlab.com:osaka-oaks-team/osaka-oaks-platform.git

vercel project update nihongo --scope jorelfujis-projects --framework nextjs \
  --install-command "cd ../.. && pnpm install --frozen-lockfile=false" \
  --build-command "cd ../.. && pnpm --filter @platform/nihongo build"

# One-shot deploy from THIS folder (does not need Git yet)
vercel --prod --yes
```

After Git is connected and Root Directory is set, pushes to GitLab deploy automatically.

---

## 3) Prefer current code today?

Use **GitHub** with Root Directory:

`CODE/osaka-oaks-platform/platform/apps/nihongo`

Or sync local platform into GitLab’s `platform/` and push `main`/`master`.

---

## Env (Production)

```bash
vercel env add NEXT_PUBLIC_PROFILE_SERVICE_URL production
# https://profile-eight-mocha.vercel.app

vercel env add NEXT_PUBLIC_LIFF_ID production
vercel env add NEXT_PUBLIC_LINE_CHANNEL_ID production
# secrets: LINE_CHANNEL_SECRET, PROFILE_SERVICE_URL, etc. — dashboard only
```

---

## 📞 Support Links

- **Vercel Monorepos:** https://vercel.com/docs/monorepos
- **GitLab Integration:** https://vercel.com/docs/git/vercel-for-gitlab
- **Next.js on Vercel:** https://vercel.com/docs/frameworks/nextjs
- **Your Project:** https://vercel.com/jorelfujis-projects/nihongo

