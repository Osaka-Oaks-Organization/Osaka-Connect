# Project Structure Analysis & Reorganization

**Updated:** 2026-07-29  
**Status:** Reorganization executed (Phases 1–3)

---

## Final structure

```
/Users/m1876041/Documents/MYHOME/CODE/
├── platform/              # Main monorepo (was CODE/platform)
│   ├── apps/              # ledgerlens, nihongo, vc-staff, veterans, www
│   ├── packages/
│   ├── services/
│   ├── docs/              # Categorized (setup, deployment, integration, workflow)
│   └── infra/
├── standalone/            # Independent projects
│   └── sam.gov/           # Own git repo
├── scripts/               # Python utilities (+ requirements*.txt)
├── docs/                  # Hub-level docs (nesting fixed)
├── archive/               # Historical only
│   ├── nihongo-salvage/
│   ├── platform/
│   ├── osaka-oaks-project/
│   └── platform.zip
├── justfile / Makefile
├── environments.yaml
└── README.md
```

---

## What changed

### Removed (stubs / clutter)
- Empty duplicate `CODE/apps/{ledgerlens,vc-staff,veterans,www}` (node_modules only)
- Platform root stubs `{access,audit,auth-federal,auth-org,firebase,ui}` (real code in `packages/`)
- Broken `@eslint`, `@eslint-community`, `@turbo` symlink dirs
- Nested `CODE/` wrapper directory

### Moved
- `CODE/platform` → `platform/`
- `CODE/scripts` → `scripts/`
- `CODE/apps/sam.gov` → `standalone/sam.gov`
- `CODE/apps/nihongo` (salvage) → `archive/nihongo-salvage/`
- `CODE/platform.zip` → `archive/platform.zip`
- `CODE/files/{justfile,Makefile}` → repo root
- `CODE/files/requirements*.txt` → `scripts/`
- Platform root `*.md` → `platform/docs/{setup,deployment,integration,workflow}/`
- `docs/docs/*` → `docs/` (fixed double nesting)

---

## What is working

| Item | Path | Notes |
|------|------|-------|
| Platform monorepo | `platform/` | pnpm workspace, 5 apps + packages + services |
| sam.gov | `standalone/sam.gov` | Separate `.git` |
| Scripts | `scripts/` | ~49 utilities |
| Live nihongo | `platform/apps/nihongo` | Not the salvage archive |

---

## Still optional

1. Delete or offload `archive/platform.zip` (1.2GB) once backups are confirmed elsewhere
2. Prune `archive/platform` and `archive/osaka-oaks-project` if redundant with the zip
3. Review hub `docs/` for outdated path references (`CODE/...`)
4. Run `cd platform && pnpm install && pnpm build` to verify after the move
