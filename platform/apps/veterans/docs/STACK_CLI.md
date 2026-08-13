# Full stack CLI setup — Okta + Neon + Vercel (free tier friendly)

VeteransConnect keeps **two planes** (ADR-0003):

| Plane     | IdP               | Roles / assurance                      |
| --------- | ----------------- | -------------------------------------- |
| Citizen   | Login.gov / ID.me | IAL2 veteran actions                   |
| Workforce | **Okta**          | `user` / `staff` / `admin` from groups |

App data (membership, cases) → **Neon**. Deploy → **Vercel**. UI → Tailwind + shadcn-style components.

## 1. Okta Developer CLI

```bash
okta login
okta apps create
# Choose: Web → OIDC → Authorization Code + PKCE
# Redirect: http://localhost:3003/api/auth/okta/callback
# Login:    http://localhost:3003
```

In Okta Admin:

1. Create groups `vc-admin`, `vc-staff`
2. Assign users
3. Authorization Server → Claims → ID Token → Groups (filter `.*` or assign groups)
4. Put org URL + client id/secret in `.env.local`

Sign-in: `/api/auth/okta`

## 2. Neon CLI

```bash
neonctl auth
neonctl projects create --name veteransconnect --region-id aws-us-east-1
neonctl connection-string veteransconnect --pooled > /tmp/vc-neon.url
export DATABASE_URL="$(cat /tmp/vc-neon.url)"
# write into .env.local:
# DATABASE_URL=postgresql://...
npm run db:push
# or: npx prisma db push
```

Schema: `prisma/schema.prisma` (`app_membership`, `benefit_case`).

## 3. Vercel CLI

```bash
vercel login
vercel link          # create/link project
vercel env add DATABASE_URL
vercel env add OKTA_ORG_URL
vercel env add OKTA_CLIENT_ID
vercel env add OKTA_CLIENT_SECRET
vercel env add SESSION_SECRET
vercel env add PROFILE_SERVICE_URL
vercel env pull .env.local
vercel --prod        # when ready
```

Update `vercel.json` install/build for this standalone app (already set to `npm install` / `npm run build`).

## 4. Local smoke (no real Okta yet)

```bash
# Profile on :8787
ALLOW_DEV_AUTH=true npm run dev

# Citizen user IAL2
open http://localhost:3003/api/auth/dev-login?role=user

# Workforce staff / admin
open 'http://localhost:3003/api/auth/dev-login?plane=workforce&role=staff'
open 'http://localhost:3003/api/auth/dev-login?plane=workforce&role=admin'
```

## 5. Role attributes

| Role    | Okta group examples | Can                                  |
| ------- | ------------------- | ------------------------------------ |
| `user`  | Everyone            | Profile, claims (if IAL2), dashboard |
| `staff` | `vc-staff`          | Staff console, manage users          |
| `admin` | `vc-admin`          | Admin console, manage staff          |

Enforcement: `src/lib/rbac.ts` + `middleware.ts`. UI badges are UX only.

## 6. OSS UI kit

- Tailwind CSS + CSS variables (shadcn-ready)
- `npx shadcn@latest add …` using `components.json`
- Seeded: `Button`, `Card`, `Badge` under `src/components/ui`
- CASL deps installed for future client ability mirrors

## 7. Docker live

```bash
./docker-dev.sh start-bg
npm run ci:live
```
