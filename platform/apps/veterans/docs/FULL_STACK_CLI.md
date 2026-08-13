# Full stack CLI — Okta + Neon + Vercel

Citizen veterans stay on **Login.gov / ID.me (IAL2)**.  
**Okta** is workforce only (staff / admin). Profile Service still owns `person_id`.

```
Login.gov/ID.me ──► /api/auth/callback ──► session(plane=citizen, roles=[user])
Okta            ──► /api/auth/okta/callback ──► session(plane=workforce, roles=…)
                              │
                              ▼
                     Neon AppMembership (optional)
```

## 0. CLIs

```bash
okta --version      # Okta Developer CLI
neonctl --version   # Neon
vercel --version    # Vercel
cp .env.example .env.local
```

## 1. Okta (workforce)

```bash
okta login
okta apps create
# Web / Next.js
# Sign-in redirect:  http://localhost:3003/api/auth/okta/callback
# Sign-out redirect: http://localhost:3003
```

In Admin Console → Directory → Groups:

| Group      | App roles                  |
| ---------- | -------------------------- |
| `vc-user`  | `user`                     |
| `vc-staff` | `user` + `staff`           |
| `vc-admin` | `user` + `staff` + `admin` |

Assign users to groups. Enable **groups** claim on the authorization server (Groups claim filter: `.*` or `vc-.*`).

`.env.local`:

```bash
OKTA_ORG_URL=https://dev-xxxxx.okta.com
OKTA_ISSUER=https://dev-xxxxx.okta.com/oauth2/default
OKTA_CLIENT_ID=…
OKTA_CLIENT_SECRET=…
OKTA_REDIRECT_URI=http://localhost:3003/api/auth/okta/callback
```

Local without Okta: `ALLOW_DEV_AUTH=true` then  
`/api/auth/dev-login?role=staff` or `?role=admin`.

## 2. Neon (Postgres)

```bash
neonctl auth
neonctl projects create --name veteransconnect --region aws-us-east-2
neonctl connection-string --project-id <id> --role-name neondb_owner
# → DATABASE_URL=postgresql://…@….neon.tech/neondb?sslmode=require

npm run db:generate
npm run db:push
```

Without `DATABASE_URL`, auth still works; membership upsert is a no-op.

## 3. Vercel

```bash
vercel login
vercel link
vercel env add DATABASE_URL
vercel env add SESSION_SECRET
vercel env add PROFILE_SERVICE_URL
vercel env add OKTA_ORG_URL
vercel env add OKTA_CLIENT_ID
vercel env add OKTA_CLIENT_SECRET
vercel env add OKTA_ISSUER
vercel --prod
```

Production redirect: `https://<project>.vercel.app/api/auth/okta/callback` (add in Okta app).

## 4. UI stack (OSS)

Already in-repo: Tailwind + shadcn-style `src/components/ui/*` (Radix, CVA, Lucide), Zod, CASL (`src/lib/ability.ts` = UX only).

```bash
npx shadcn@latest add input form dialog avatar table
```

## 5. RBAC rule

| Role  | Source                        | Can                       |
| ----- | ----------------------------- | ------------------------- |
| user  | citizen IdP or default Okta   | own profile, cases        |
| staff | Okta group `vc-staff` / staff | + manage users (`/staff`) |
| admin | Okta group `vc-admin` / admin | + `/admin`                |

**Server** (`src/lib/rbac.ts` + middleware) is the security boundary. CASL hides buttons only.

## Verify

| Check           | URL                              |
| --------------- | -------------------------------- |
| Dev citizen     | `/api/auth/dev-login`            |
| Dev staff       | `/api/auth/dev-login?role=staff` |
| Okta start      | `/api/auth/okta`                 |
| Session + roles | `/api/auth/me`                   |
| Staff UI        | `/staff`                         |
| Admin UI        | `/admin`                         |

See also `docs/FULL_STACK.md` (citizen ADR), `docs/HOSTED_INFERENCE.md` (LLM), and `docs/WEB_UI_GLOSSARY.md` (UI landmarks).
