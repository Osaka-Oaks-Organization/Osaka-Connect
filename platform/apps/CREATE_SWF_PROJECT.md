# Create Space Force Portal (swf.okta.mil)

## Quick Setup

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps

# Create new Next.js app
npx create-next-app@latest swf-portal \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --no-src-dir

cd swf-portal
```

---

## Project Structure

```
apps/
├── veterans/              # Veteran benefits (Login.gov + Okta civilian)
│   ├── Port: 3003
│   ├── OKTA_ORG_URL: login.osakaoaks.org
│   └── Audience: Veterans + civilian workforce
│
└── swf-portal/           # Space Force workforce (CAC + swf.okta.mil)
    ├── Port: 3004
    ├── OKTA_ORG_URL: swf.okta.mil
    └── Audience: DoD/Space Force CAC users
```

---

## Environment Configuration

### `.env.local` for swf-portal

```bash
# Space Force Portal Configuration
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3004
PORT=3004
HOSTNAME=0.0.0.0

# Session encryption
SESSION_SECRET=<generate with: openssl rand -base64 32>
SESSION_DURATION_SECONDS=3600

# Space Force Okta (.mil domain)
OKTA_DOMAIN=swf.okta.mil
OKTA_ORG_URL=https://swf.okta.mil
OKTA_CLIENT_ID=<your_swf_okta_client_id>
OKTA_CLIENT_SECRET=<your_swf_okta_client_secret>
OKTA_ISSUER=https://swf.okta.mil/oauth2/default
OKTA_AUTHORIZE_BASE=https://swf.okta.mil/oauth2/default
OKTA_REDIRECT_URI=http://localhost:3004/api/auth/okta/callback
OKTA_POST_LOGOUT_REDIRECT_URI=http://localhost:3004
OKTA_SCOPES=openid profile email groups

# CAC/PIV (if using certificate auth)
ENABLE_CAC_AUTH=true
```

---

## Docker Setup

### `docker-compose.yml` for swf-portal

```yaml
version: '3.9'

services:
  swf-portal-prod:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: swf-portal-prod
    ports:
      - "3004:3004"
    env_file:
      - path: .env.local
        required: false
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL:-http://localhost:3004}
      - PORT=3004
      - HOSTNAME=0.0.0.0
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://127.0.0.1:3004/api/health').then(r=>r.ok?process.exit(0):process.exit(1)).catch(()=>process.exit(1))"]
      interval: 10s
      timeout: 5s
      retries: 3
      start_period: 20s
```

---

## Key Differences from Veterans App

| Feature | Veterans App | SWF Portal |
|---------|--------------|------------|
| **Port** | 3003 | 3004 |
| **Identity** | Login.gov + Okta civilian | Okta .mil + CAC/PIV |
| **Domain** | login.osakaoaks.org | swf.okta.mil |
| **Audience** | Veterans + civilian staff | DoD/Space Force personnel |
| **Auth Level** | IAL1/IAL2 | CAC (PKI certificates) |
| **Redirect** | /api/auth/okta/callback | /api/auth/okta/callback |

---

## Files to Copy from Veterans App

Copy and modify these core files:

```bash
# Authentication helpers
cp ../veterans/src/lib/auth-okta.ts ./src/lib/auth-okta.ts
cp ../veterans/src/infra/session.ts ./src/infra/session.ts

# API routes
mkdir -p app/api/auth/okta
cp -r ../veterans/app/api/auth/okta/* ./app/api/auth/okta/

# Update all references:
# - Change ports: 3003 → 3004
# - Change domains: login.osakaoaks.org → swf.okta.mil
```

---

## Shared Code (Optional Monorepo Packages)

Consider creating shared workspace packages:

```
platform/
├── apps/
│   ├── veterans/
│   └── swf-portal/
└── packages/          # Shared code
    ├── auth-okta/     # Okta OIDC helpers (reusable)
    ├── session/       # Session encryption
    └── ui/            # Shared UI components
```

**package.json** for shared auth:

```json
{
  "name": "@platform/auth-okta",
  "main": "./src/index.ts",
  "dependencies": {
    "jose": "^5.0.0"
  }
}
```

Then import in both apps:

```typescript
import { oktaConfigFromEnv } from '@platform/auth-okta';
```

---

## Development Workflow

### Run both apps simultaneously:

```bash
# Terminal 1 - Veterans app
cd platform/apps/veterans
npm run dev
# → http://localhost:3003

# Terminal 2 - SWF Portal
cd platform/apps/swf-portal
npm run dev
# → http://localhost:3004
```

### Or use Docker Compose for both:

Create `platform/docker-compose.yml`:

```yaml
version: '3.9'

services:
  veterans:
    build: ./apps/veterans
    ports:
      - "3003:3003"
    
  swf-portal:
    build: ./apps/swf-portal
    ports:
      - "3004:3004"
```

```bash
# Start both
docker compose up -d

# View logs
docker compose logs -f veterans
docker compose logs -f swf-portal
```

---

## Security Considerations

### CAC/PIV Certificate Validation

If `swf.okta.mil` requires client certificates:

1. **Nginx reverse proxy** for TLS client cert validation
2. **Certificate headers** passed to Next.js
3. **Subject DN extraction** for user identity

Example Nginx config:

```nginx
server {
  listen 443 ssl;
  server_name swf-portal.local;
  
  ssl_certificate /etc/ssl/certs/server.crt;
  ssl_certificate_key /etc/ssl/private/server.key;
  
  # Require CAC
  ssl_client_certificate /etc/ssl/certs/dod_ca_bundle.pem;
  ssl_verify_client on;
  
  location / {
    proxy_pass http://localhost:3004;
    proxy_set_header X-Client-Cert-DN $ssl_client_s_dn;
  }
}
```

---

## Testing Space Force Okta

### 1. Get credentials from swf.okta.mil admin

You'll need access to the Space Force Okta admin console to create an OIDC app.

### 2. Test discovery endpoint

```bash
curl -s https://swf.okta.mil/.well-known/openid-configuration | jq .
```

### 3. Configure redirect URIs

In swf.okta.mil admin:
- `http://localhost:3004/api/auth/okta/callback` (dev)
- `https://your-production-domain.mil/api/auth/okta/callback` (prod)

### 4. Test authentication

```bash
open http://localhost:3004/api/auth/okta
```

---

## Deployment

### Separate deployments

Each app gets its own:
- **Domain**: veterans.osakaoaks.org vs swf-portal.mil
- **Secrets**: Different CLIENT_ID/SECRET pairs
- **Infrastructure**: Separate containers/servers

### Benefits

✅ **Isolation** - Veteran data separate from DoD/classified  
✅ **Security** - Different auth boundaries  
✅ **Compliance** - Meet .mil domain requirements  
✅ **Scaling** - Scale independently  
✅ **Maintenance** - Deploy without affecting other app

---

## Next Steps

1. Create the new project:
   ```bash
   cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps
   npx create-next-app@latest swf-portal
   ```

2. Copy this file to the new project:
   ```bash
   cp CREATE_SWF_PROJECT.md swf-portal/
   ```

3. Set up Okta app in swf.okta.mil admin console

4. Configure `.env.local` with swf.okta.mil credentials

5. Test authentication flow

---

**Questions to answer:**

- Do you have access to swf.okta.mil admin console?
- Do you need CAC/PIV certificate authentication?
- Will this app share a database with veterans app?
- What's the target deployment environment (.mil network)?
