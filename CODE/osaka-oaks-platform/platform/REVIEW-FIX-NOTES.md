# Review / Git hygiene fix (2026-07-22)

## What was wrong
- Checked out **`master`** (legacy GitLab) instead of **`main`** (GitHub / Osaka-Connect)
- Accidentally staged **tens of thousands** of junk files: `node_modules/`, `.next/`, `.turbo/cache`
- Blocked checkout to `main` until that mess was cleared
- No open GitHub PRs/issues/Actions runs to triage (`Osaka-Connect` has no open PRs; no workflow runs listed)

## What we fixed
- Reset `master` mess; switched to **`main`** (matches `github/main` @ `7db16507`)
- Confirmed nihongo source restored (incl. kana ー / mora fix; secret credential docs still absent)
- Hardened root `.gitignore` for `node_modules`, `.next`, `.turbo`, `out`
- Strengthened **GitLens** in `.vscode/settings.json` (blame, code lens, graph, SCM)

## GitLens (use these)
1. Command Palette → **GitLens: Show Commit Graph**
2. **GitLens: Compare References** → `main` ↔ `2026-07-22-lu53` or `master`
3. Click gutter blame / status bar commit for file history
4. SCM view → Commit Details for review of local changes before commit

## Gates
Run after `pnpm install` in `CODE/osaka-oaks-platform/platform`:
```bash
pnpm --filter @platform/nihongo test
pnpm --filter @platform/ledgerlens test
pnpm --filter @platform/nihongo build
```

## Do not
- Commit from `master` with staged `.next` / `node_modules`
- Re-add `LINE-CREDENTIALS-SETUP.md` / similar secret docs
- `git add .` at repo root without checking `git status`
