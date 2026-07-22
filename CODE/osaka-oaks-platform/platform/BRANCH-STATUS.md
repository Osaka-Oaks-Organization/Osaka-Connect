# Branch & Quality Status

**Generated:** 2026-07-22T19:00Z  
**Repo root:** `/Users/m1876041/Documents/MYHOME/CODE`  
**Platform:** `CODE/osaka-oaks-platform/platform`

---

## Branch map

| Branch | Tip | vs `github/main` | Notes |
|--------|-----|------------------|-------|
| `github/main` | `1f33278` | — | Remote production tip |
| `main` (local) | `6663fab` | **ahead 5** | Not pushed yet |
| `2026-07-22-lu53` (current) | `f425aa7` + WIP | ahead of local main by 2 | Feature work |
| `feature/platform-monorepo-setup` | `9f2f94e` | diverged (15 behind / 40 ahead) | Do **not** merge as-is |
| `master` / `origin/master` | legacy GitLab | behind remote | Prefer `main` / GitHub |

```
github/main (1f33278)
    └── +5 commits → local main (6663fab)
            └── +2 commits → 2026-07-22-lu53 (f425aa7)
```

---

## Quality gate (feature branch working tree)

| Check | Result |
|-------|--------|
| `@platform/nihongo` build | PASS |
| `@platform/ledgerlens` build | PASS |
| `@platform/veterans` build | PASS |
| `@platform/vc-staff` build | PASS |
| `@platform/www` build | PASS |
| `@platform/nihongo` test | PASS (after mora ー fix) |
| `@platform/ledgerlens` test | PASS |
| GitHub Actions via `gh` | **BLOCKED** — `gh auth` token invalid |

Build logs + stamp: `platform/artifacts/`

---

## Blockers before merge → `main`

1. **Secrets in history** — commit `f425aa7` added docs with real LINE/Adobe secrets. Those files are **removed from the index** in the working tree; rotate credentials anyway (they were committed once).
2. **`gh auth refresh`** — required to see CI / open PRs.
3. **Push local `main`** — 5 commits not on `github/main` yet.
4. **`feature/platform-monorepo-setup`** — large divergence; park it; cherry-pick only what you need.

---

## GitLens / local debug

```bash
# Status + graph
git status -sb
git log --oneline --graph --decorate --all -20

# Compare feature → main
git diff main...HEAD --stat

# GitLens (Cursor/VS Code)
# Command Palette → "GitLens: Show Commit Graph"
# Command Palette → "GitLens: Compare References" → main ↔ 2026-07-22-lu53
```

Suggested `.vscode` GitLens toggles (user settings):
- `gitlens.currentLine.enabled`: true  
- `gitlens.codeLens.enabled`: true  
- `gitlens.graph.layout`: editor  

---

## Recommended merge sequence

```bash
# 1) Fix auth for CI visibility
gh auth refresh -h github.com

# 2) On feature branch: commit security + mora fix, then
git checkout main
git merge --ff-only 2026-07-22-lu53   # or merge commit if preferred

# 3) Re-run gates on main
cd CODE/osaka-oaks-platform/platform
pnpm -r build
pnpm --filter @platform/nihongo test
pnpm --filter @platform/ledgerlens test

# 4) Push (explicit)
git push github main
```

**Do not** re-add `LINE-CREDENTIALS-SETUP.md`, `SETUP-NOW.md`, `DEPLOY-NIHONPRACTICE.md`, `DEPLOY-COMMANDS.md`, `CHECKLIST-NIHONPRACTICE.md` (secret material). Local backup: `/tmp/osaka-secret-docs-backup`.

---

## Artifacts created

| Path | Purpose |
|------|---------|
| `platform/artifacts/build-*.log` | Per-app Next.js build output |
| `platform/artifacts/test-*.log` | Vitest output |
| `platform/artifacts/BUILD_SUMMARY.txt` | Pass list |
| `platform/artifacts/BUILD_STAMP.txt` | UTC stamp |
| `platform/BRANCH-STATUS.md` | This report |
