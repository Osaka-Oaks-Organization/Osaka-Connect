# OsakaOaks Development Hub

Clean workspace layout for the OsakaOaks platform and related projects.

## Structure

```
.
├── platform/          # Main monorepo (pnpm + turbo)
│   ├── apps/          # ledgerlens, nihongo, vc-staff, veterans, www
│   ├── packages/      # Shared libraries
│   ├── services/      # Backend services (e.g. profile)
│   ├── docs/          # Platform docs (setup, deploy, integration)
│   └── infra/         # Infrastructure
├── standalone/        # Independent repos
│   └── sam.gov/       # Federal contracts app (own git)
├── scripts/           # Python / shell utilities
├── docs/              # Hub-level guides & runbooks
├── archive/           # Historical / salvage / large backups
├── justfile           # Task runner
├── Makefile
└── environments.yaml  # Environment inventory
```

## What is working

| Area | Status | Path |
|------|--------|------|
| Platform monorepo | Active | `platform/` |
| ledgerlens | Active | `platform/apps/ledgerlens` |
| nihongo | Active | `platform/apps/nihongo` |
| vc-staff | Active | `platform/apps/vc-staff` |
| veterans | Active | `platform/apps/veterans` |
| www | Active | `platform/apps/www` |
| sam.gov | Active (separate git) | `standalone/sam.gov` |
| Dev scripts | Active | `scripts/` |

## Quick start

```bash
# Platform monorepo
cd platform
pnpm install
pnpm dev

# sam.gov (standalone)
cd standalone/sam.gov
npm install
```

Platform details: [platform/README.md](platform/README.md)  
Docs index: [docs/README.md](docs/README.md)

## Archive

Not for day-to-day work:

- `archive/nihongo-salvage/` — old salvage dump (live app is in `platform/apps/nihongo`)
- `archive/platform/` / `archive/osaka-oaks-project/` — old copies
- `archive/platform.zip` — 1.2GB backup (safe to move off-disk when confirmed)

## Reorganization

See [ORGANIZATION-ANALYSIS.md](ORGANIZATION-ANALYSIS.md) for the analysis and what changed.
