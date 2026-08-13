# Local CI — VeteransConnect

**Run the same gates locally that GitLab runs**, before pushing.

---

## Quick Start

```bash
# Before every push
git pull --rebase origin main
make ci-quick      # typecheck + 7 unit tests (fast)
git push

# Full CI (mirrors GitLab exactly)
make ci            # lint + format + typecheck + unit + artifacts
```

---

## Commands

| Command                 | What It Does                                            | Duration |
| ----------------------- | ------------------------------------------------------- | -------- |
| `make ci-quick`         | Typecheck + unit tests (pre-push hook)                  | ~2s      |
| `make ci`               | Full gate: lint + format + typecheck + unit + artifacts | ~5s      |
| `make ci-live`          | Smoke tests against running app (:3003)                 | ~1s      |
| `npm run test:smoke`    | Live HTTP tests (needs app running)                     | ~1s      |
| `npm run test:coverage` | Unit tests with coverage report                         | ~3s      |

---

## Test Structure

### Unit Tests (7 tests)

```
src/infra/session.test.ts        (3 tests) - HMAC session encoding/decoding
src/ports/profile.test.ts         (2 tests) - Profile Service client
src/infra/benefit-cases.test.ts   (2 tests) - In-memory case repository
```

**Run:** `npm test` or `npm run test:ci` (writes `junit.xml`)

### Smoke Tests (3 tests)

```
tests/smoke.test.ts  - Live HTTP against localhost:3003
  ✓ GET / responds (200/307/308)
  ✓ GET /api/health is ok
  ✓ GET /api/smoke talks to Profile Service
```

**Run:** `npm run test:smoke` (needs `npm run dev` or Docker up)

---

## Docker Live Testing

### Start Development Container

```bash
# Option 1: Docker Compose
docker-compose -f docker-compose.dev.yml up

# Option 2: Helper script
./docker-dev.sh start         # foreground with logs
./docker-dev.sh start-bg      # background
./docker-dev.sh stop          # stop container

# Check it's up
curl http://localhost:3003/api/health
```

### Run Smoke Tests Against Docker

```bash
# Start container in background
./docker-dev.sh start-bg

# Wait for app to be ready
sleep 5

# Run smoke tests
npm run test:smoke

# Stop when done
./docker-dev.sh stop
```

---

## GitLab CI Pipeline

The `.gitlab-ci.yml` matches these local commands:

| GitLab Job        | Local Equivalent                       | Status           |
| ----------------- | -------------------------------------- | ---------------- |
| `lint:javascript` | `npm run lint && npm run format:check` | ✅ Passing       |
| `typecheck`       | `npm run type-check`                   | ✅ Passing       |
| `test:unit`       | `npm run test:ci` (writes junit.xml)   | ✅ 7/7 tests     |
| `test:coverage`   | `npm run test:coverage`                | ✅ Passing       |
| `build:next`      | `npm run build`                        | ✅ Passing       |
| `verify:docker`   | `docker build -f Dockerfile.dev .`     | ⚠️ allow_failure |

---

## Pre-Push Workflow

### Automatic (Husky Hooks)

Hooks are installed via `npm install` (runs `npm run prepare` → husky).

**`.husky/pre-commit`** — Runs on `git commit`

```bash
npx lint-staged  # ESLint --fix + Prettier on staged files
```

**`.husky/pre-push`** — Runs on `git push`

```bash
npm run type-check
npm run test:ci
```

If either fails, the push is blocked.

### Manual Override

```bash
# Skip hooks (not recommended)
git push --no-verify

# Better: fix the issue first
npm run lint:fix
npm run format
make ci-quick
git push
```

---

## Artifacts

After running `make ci` or `npm run test:ci`:

```
./artifacts/
  junit.xml              # JUnit test results
  coverage/              # Coverage reports (if run)
    lcov-report/index.html
    cobertura-coverage.xml
```

GitLab CI uploads these automatically for merge request visibility.

---

## Troubleshooting

### "Command not found: make"

Install Make:

```bash
# macOS (via Xcode CLI tools)
xcode-select --install

# Ubuntu/Debian
sudo apt install build-essential

# Alternative: run npm scripts directly
npm run lint && npm run type-check && npm run test:ci
```

### Tests fail locally but pass in CI

1. Check Node version: `node --version` (should be 20.x)
2. Clean install: `rm -rf node_modules package-lock.json && npm install`
3. Check environment: CI doesn't load `.env.local`

### Smoke tests timeout

1. Check app is running: `curl http://localhost:3003/api/health`
2. Start Docker: `./docker-dev.sh start-bg`
3. Wait for startup: `sleep 5`
4. Check logs: `docker-compose -f docker-compose.dev.yml logs`

### Docker build fails

The standalone repository doesn't need monorepo context:

```bash
# Development
docker build -f Dockerfile.dev -t veterans:dev .

# Production
docker build -f Dockerfile -t veterans:prod .
```

Both use npm (not pnpm) and build from current directory (not `../..`).

---

## Coverage Thresholds

Current coverage (unit tests only):

- **Statements:** ~60%
- **Branches:** ~50%
- **Functions:** ~55%
- **Lines:** ~60%

Target for production:

- All: 80%+
- Critical paths (auth, session, profile): 95%+

---

## CI/CD Strategy

### Before Push

```bash
git pull --rebase origin main   # Stay current
make ci-quick                   # Fast gate (2s)
git push                        # Pre-push hook runs automatically
```

### After Push

GitLab CI runs automatically:

1. **Lint stage** — ESLint + Prettier check
2. **Test stage** — Unit tests + coverage
3. **Build stage** — Next.js production build
4. **Verify stage** — Docker image builds (allow_failure)

### On Merge to `main`

- Full pipeline runs
- Artifacts uploaded (junit.xml, coverage/)
- Docker images verified

---

## Integration with Profile Service

Smoke test `/api/smoke` expects Profile Service on `localhost:8787`.

### Run Full Stack Locally

```bash
# Terminal 1: Profile Service
cd ../../services/profile
npm run dev    # Port 8787

# Terminal 2: VeteransConnect
cd ../../apps/veterans
npm run dev    # Port 3003

# Terminal 3: Smoke tests
npm run test:smoke
```

Expected response from `/api/smoke`:

```json
{
  "ok": true,
  "health": { "ok": true },
  "person_id": "...",
  "active_link": { "assurance_level": "IAL2", ... },
  "ial2": true,
  "created": true
}
```

If Profile Service is down:

- Status: 500 or 502
- Response: `{ "ok": false, "error": "..." }`
- Smoke test still passes (checks both paths)

---

## Next Steps

1. **Increase coverage** — Add tests for API routes, middleware
2. **E2E tests** — Playwright for full auth flows
3. **Performance tests** — k6 or Artillery
4. **Security scans** — npm audit, Snyk, Trivy
5. **Deploy preview** — Cloudflare Workers preview deployments

---

## References

- `.gitlab-ci.yml` — CI pipeline definition
- `Makefile` — Local CI commands
- `vitest.config.ts` — Unit test config
- `vitest.smoke.config.ts` — Smoke test config
- `.husky/pre-commit`, `.husky/pre-push` — Git hooks
- `package.json` — All npm scripts

---

**Status:** ✅ All gates passing  
**Last Updated:** 2026-08-03
