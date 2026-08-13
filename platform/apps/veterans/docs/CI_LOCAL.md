# Local CI + GitLab jobs (keep diffs small)

Run the **same gates** GitLab will run **before** you push. That avoids failed pipelines, big rework diffs, and “fallen behind” loops.

## One-liner

```bash
git pull --rebase origin main   # stay current first
pnpm ci                         # = make ci
```

## Commands

| Command                             | What                                         | When                             |
| ----------------------------------- | -------------------------------------------- | -------------------------------- |
| `pnpm ci` / `make ci`               | lint + format + typecheck + unit + artifacts | Before every push                |
| `pnpm ci:quick` / `make ci-quick`   | typecheck + unit                             | Fast (husky pre-push)            |
| `pnpm ci:docker` / `make ci-docker` | Same as CI inside Docker                     | Match GitLab node image          |
| `pnpm ci:live` / `make ci-live`     | curl health/smoke on `:3003`                 | After `./docker-dev.sh start-bg` |
| `pnpm docker:stack`                 | Profile + app live                           | Full local stack                 |

Artifacts land in `./artifacts/` (`junit.xml`, `coverage/`) — same kinds GitLab stores.

## Stay in sync (avoid diverge / failed push)

1. **Work on `main` or a short-lived feature branch** — not `experimental/credit-score-modules` (old LedgerLens CI).
2. **Pull before push:** `git pull --rebase origin main`
3. **Run `pnpm ci` locally** — husky pre-push already runs `ci:quick`
4. **Small commits** — don’t stage `CODE/` nested trees (gitignored)
5. **Don’t force-push `main`** unless you explicitly mean to

## GitLab

`.gitlab-ci.yml` jobs: `lint:javascript`, `typecheck`, `test:unit` (+ junit), `test:coverage`, `build:next`, `verify:docker`.

If a job fails on GitLab after local green, re-run with `pnpm ci:docker` — that uses the same Node image shape as CI.
