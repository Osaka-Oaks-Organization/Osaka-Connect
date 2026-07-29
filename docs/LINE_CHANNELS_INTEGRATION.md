# Nihon Quest / Pacific Bridge — LINE + Profile + free hosting

## Security first

You pasted **channel secrets** and a **long-lived Messaging access token** into chat.
Treat them as exposed:

1. LINE Developers → each channel → **Issue / reissue Channel secret** (and revoke old token)
2. Put new values only in **Vercel Environment Variables** / 1Password — never in git
3. Do not commit `.env.local`

---

## Your two LINE channels (different jobs)

| Channel | ID | Role |
|---|---|---|
| **Pacific Bridge Login** (LINE Login + LIFF) | `2010571572` | User sign-in → Profile Service `person_id` |
| **Nihon Connect** (Messaging API / bot) | `2010571625` | Webhook, push, Official Account `@176jvwfk` |

Login/LIFF never uses the Messaging channel secret for OAuth.

### Recommended LIFF app (fullstack)

| Name | LIFF ID |
|---|---|
| **Nihon Quest Fullstack** | `2010571572-kPBeDcIs` |
| URL | `https://liff.line.me/2010571572-kPBeDcIs` |

Point its endpoint at your Vercel app (HTTPS):

```bash
liff-cli channel use 2010571572
liff-cli app update \
  --liff-id 2010571572-kPBeDcIs \
  --endpoint-url "https://nihonpractice-z5ms.vercel.app"
```

---

## Free stack (recommended)

| Piece | Free host | Why |
|---|---|---|
| Next app (nihongo) | **Vercel** Hobby | Already `nihonpractice-z5ms.vercel.app` |
| Profile Service | **Vercel** + **Neon** free Postgres | Canonical `person_id` |
| Game / learner data | **Firebase** Spark (Firestore) | Free tier, per-app domain data |
| LINE | LINE Developers free | Login + Messaging |

Firebase Auth is optional here — LINE Login is your IdP; Firebase stores progress keyed by `person_id`.

```
LIFF / LINE Login (2010571572)
        │
        ▼
nihongo on Vercel  ──POST /api/auth/line──►  verify token
        │                                       │
        │                                       ▼
        │                              Profile Service (Vercel+Neon)
        │                                       │
        │◄──────── person_id cookie ────────────┘
        ▼
Firebase Firestore  (players/{person_id}/…)
```

Messaging webhook (separate):

```
LINE bot (2010571625) → POST /api/line/webhook → ack events
```

---

## Vercel env (nihonpractice / nihongo project)

Set in Vercel Dashboard → Project → Settings → Environment Variables  
(**values from console after you rotate secrets**):

```bash
# Profile
PROFILE_SERVICE_URL=https://<your-profile-service>.vercel.app
PROFILE_SERVICE_TOKEN=<random shared secret>

# LINE Login (Pacific Bridge Login)
LINE_CHANNEL_ID=2010571572
LINE_CHANNEL_SECRET=<rotate — Login channel>
LINE_REDIRECT_URI=https://nihonpractice-z5ms.vercel.app/api/auth/line/callback
NEXT_PUBLIC_LINE_LIFF_ID=2010571572-kPBeDcIs
NEXT_PUBLIC_LIFF_ID=2010571572-kPBeDcIs

# Messaging (Nihon Connect) — webhook only
LINE_MESSAGING_CHANNEL_ID=2010571625
LINE_MESSAGING_CHANNEL_SECRET=<rotate — Messaging channel>
# Prefer short-lived tokens via channel access token API; avoid committing long-lived tokens

# Firebase (client — public)
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=nihongo-prod
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

---

## Routes already wired in this repo

| Console URL | App route |
|---|---|
| Callback `…/api/auth/line/callback` | `app/api/auth/line/callback/route.ts` |
| LIFF → `POST /api/auth/line` | `app/api/auth/line/route.ts` |
| Webhook `…/api/line/webhook` | `app/api/line/webhook/route.ts` |

---

## Integrate steps (order)

1. **Rotate** LINE secrets/tokens (chat exposure).
2. Deploy / confirm **Profile Service** on Vercel (+ Neon schema `001_init.sql`).
3. Set env on **nihonpractice** Vercel project (above).
4. Redeploy nihongo: `cd apps/nihongo && vercel --prod` (or preview).
5. `liff-cli app update` endpoint → `https://nihonpractice-z5ms.vercel.app`.
6. Open `https://liff.line.me/2010571572-kPBeDcIs` → login → cookie `person_id`.
7. Write Firestore docs under `players/{person_id}/…` only.

Webhook is already pointed at your Vercel URL — after env has Messaging secret, “Verify” in LINE console should succeed.

---

## Do not mix

- Don’t use Messaging channel ID `2010571625` for LINE Login / LIFF.
- Don’t use Login channel for bot push (use Messaging access token).
- Don’t call Profile Service with unverified browser `userId` — always BFF + LINE userinfo.
