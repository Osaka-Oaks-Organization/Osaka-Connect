# Firebase CLI Quick Reference

**LedgerLens only** (`osaka-oaks-ledgerlens`) — from repo root `osaka-oaks-platform`:

```bash
just firebase-deploy-ledgerlens-dry
just firebase-preview-ledgerlens preview-$(date +%Y%m%d)
just firebase-deploy-ledgerlens
```

**Nihongo only** (`nihongo-quest-40b71`):

```bash
just firebase-deploy-nihongo
just firebase-deploy-nihongo-dev
```

| Recipe | Project |
|--------|---------|
| `just firebase-deploy-ledgerlens` | `osaka-oaks-ledgerlens` |
| `just firebase-deploy-nihongo` | `nihongo-quest-40b71` |
| `just firebase-projects` | overview |

**Notes**
- `pnpm` / filters run under `platform/` (not the git repo root alone).
- Recipes always pass `--project` so a wrong `firebase use` cannot cross-deploy.
- Firebase Hosting for LedgerLens is a **static export** (`out/`). PDF `/api/pdf/extract` needs Vercel (or `NEXT_PUBLIC_PDF_API_URL`).
- Smoke only with a real URL from deploy output — not placeholders.
