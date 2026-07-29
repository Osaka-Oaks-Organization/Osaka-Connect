# Full-stack preview: Vercel + Firebase + Profile Service

Test path for **identity → profile → app** on hosted previews.

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│ Firebase        │     │ Profile Service  │     │ Next apps       │
│ Auth/Firestore   │     │ (Vercel + Neon)  │     │ (Vercel)        │
│ nihongo-prod    │     │ person_id, links │◄────│ nihongo         │
│ veterans-prod   │     │ assurance        │◄────│ veterans        │
└─────────────────┘     └──────────────────┘     └─────────────────┘
```

**Source of truth monorepo:** `CODE/CODE/osaka-oaks-platform/platform`  
(Your shell `CODE/platform/apps` is a thin stub — deploy from osaka-oaks-platform.)

---

## 0. Re-auth CLIs (required on your machine)

```bash
# Fix cache perms if Vercel errors on package-updates lock
sudo chown -R "$USER" ~/Library/Caches/com.vercel.cli ~/.config 2>/dev/null || true

vercel login
firebase login --reauth

vercel whoami
firebase projects:list
```

Expected Firebase projects (from `.firebaserc`): `nihongo-prod`, `veterans-prod`.

---

## 1. Profile Service on Vercel (+ optional Neon)

```bash
cd CODE/CODE/osaka-oaks-platform/platform/services/profile

# Optional but recommended for sticky data across cold starts:
# Create free Neon DB → apply schema/001_init.sql → copy connection string

vercel link          # create project: profile-service
vercel env add DATABASE_URL production
vercel env add DATABASE_URL preview
vercel env add PROFILE_SERVICE_TOKEN production
vercel env add PROFILE_SERVICE_TOKEN preview

vercel               # preview deploy
# → note URL, e.g. https://profile-service-xxx.vercel.app
curl -s https://<PROFILE_URL>/health
```

Without `DATABASE_URL`, preview uses **in-memory** store (OK for smoke; resets on cold start).

---

## 2. Firebase (Auth + Firestore rules)

Apps use **Vercel for Next.js**; Firebase holds Auth/Firestore domain data.

```bash
# Nihon Quest
cd ../../apps/nihongo
firebase use nihongo-prod
firebase deploy --only firestore:rules,firestore:indexes

# VeteransConnect
cd ../veterans
firebase use veterans-prod
firebase deploy --only firestore:rules,firestore:indexes
```

Enable **Anonymous** or **Google** (and later LINE) in Firebase Console → Authentication for nihongo smoke if needed.

Copy web config into Vercel env:

| Env | App |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | both |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | both |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `nihongo-prod` / `veterans-prod` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | both |

---

## 3. Deploy app previews (Vercel)

### nihongo (LINE / Firebase consumer)

```bash
cd CODE/CODE/osaka-oaks-platform/platform/apps/nihongo
vercel link

vercel env add PROFILE_SERVICE_URL preview
# value: https://<PROFILE_URL>   (no trailing slash)

vercel env add PROFILE_SERVICE_TOKEN preview
vercel env add NEXT_PUBLIC_FIREBASE_PROJECT_ID preview   # nihongo-prod
vercel env add NEXT_PUBLIC_LINE_LIFF_ID preview           # from liff-cli

vercel
# open / and /api/smoke
```

### veterans (IAL2 smoke via Profile)

```bash
cd ../veterans
vercel link
# same PROFILE_SERVICE_* envs
vercel env add NEXT_PUBLIC_FIREBASE_PROJECT_ID preview   # veterans-prod
vercel
curl -s https://<VETERANS_URL>/api/smoke | jq .
# expect: ok:true, ial2:true, person_id
```

---

## 4. LIFF against Vercel HTTPS

After nihongo preview URL exists:

```bash
liff-cli channel use 2010571572
liff-cli app create \
  --name "Nihon Quest Preview" \
  --endpoint-url "https://<NIHONGO_VERCEL_URL>" \
  --view-type full

# or update existing
liff-cli app update --liff-id <LIFF_ID> --endpoint-url "https://<NIHONGO_VERCEL_URL>"
```

Open LIFF URL on phone / LINE — hits Vercel over HTTPS (no `liff-cli serve` needed for cloud preview).

---

## 5. Smoke checklist

| Step | Command / URL | Pass |
|---|---|---|
| Profile health | `curl https://<PROFILE>/health` | `{"ok":true,...}` |
| Nihongo page | `https://<NIHONGO>/` | Profile Service **UP** |
| Nihongo resolve | `https://<NIHONGO>/api/smoke` | `person_id` + `line` link |
| Veterans resolve | `https://<VETERANS>/api/smoke` | `ial2: true` |
| Firebase rules | `firebase deploy --only firestore:rules` | success |
| LIFF endpoint | LINE → LIFF URL | loads nihongo preview |

---

## 6. One-liner local smoke (before deploy)

```bash
cd CODE/CODE/osaka-oaks-platform/platform
pnpm --filter @platform/profile-service test
pnpm --filter @platform/profile-service dev   # :8787
# other terminal:
PROFILE_SERVICE_URL=http://127.0.0.1:8787 pnpm --filter @platform/nihongo dev
# open http://localhost:3000/api/smoke
```

Or: `./scripts/smoke-full-stack.sh` (local profile + curl checks).

---

## Notes

- **Preview memory store** loses persons on Profile cold start — use Neon for durable tests.
- Do not point production LIFF at a throwaway preview URL long-term.
- Keep VA / Login.gov secrets in Vercel env / 1Password only.
