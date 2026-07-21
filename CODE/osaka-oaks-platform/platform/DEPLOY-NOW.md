# Deploy — Vercel (full Next.js + APIs) + Firebase (static only)

## Reality check

| Target | What works |
|--------|------------|
| **Vercel** | Full apps: API routes (weather, LINE, PDF), Profile Service |
| **Firebase Hosting** (`firebase.json` → `apps/*/out`) | **Static export only** — no `/api/*`. Nihongo/LedgerLens need Vercel for APIs. |

Firebase CLI currently needs re-auth on this machine:

```bash
firebase login --reauth
```

---

## 1) Profile Service → Vercel

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/services/profile
vercel --prod --yes
# Production alias (example): https://profile-eight-mocha.vercel.app
curl https://profile-eight-mocha.vercel.app/health
```

Optional later: `vercel env add DATABASE_URL` (Neon) + apply `schema/001_init.sql`.

---

## 2) Nihongo → Vercel (recommended)

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/nihongo
vercel link --yes
vercel env add PROFILE_SERVICE_URL production   # https://profile-eight-mocha.vercel.app
vercel env add NEXT_PUBLIC_LINE_LIFF_ID production  # 2010571572-kPBeDcIs
vercel --prod --yes
```

Point LIFF endpoint at the Vercel URL:

```bash
liff-cli app update --liff-id 2010571572-kPBeDcIs --endpoint-url "https://<NIHONGO_VERCEL_URL>"
```

---

## 3) LedgerLens → Vercel

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens
vercel link --yes
vercel env add ADOBE_PDF_CLIENT_ID production
vercel env add ADOBE_PDF_CLIENT_SECRET production
vercel --prod --yes
```

---

## 4) Firebase Hosting (after `firebase login --reauth`)

Only after apps can produce `out/` (static). Current Next apps are **not** `output: 'export'`, so skip Firebase until you add a static export pipeline or use Firebase App Hosting for Next.

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
firebase login --reauth
firebase use osaka-oaks-platform
# firebase deploy --only hosting:www   # when www has apps/www/out
```

Planned Firebase URLs (once static builds exist):

- https://nihongo-osaka-oaks.web.app
- https://ledgerlens-osaka-oaks.web.app
- https://veterans-osaka-oaks.web.app
- https://vcstaff-osaka-oaks.web.app
- https://osaka-oaks-www.web.app
