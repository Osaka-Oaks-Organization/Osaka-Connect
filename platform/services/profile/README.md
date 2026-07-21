# Profile Service

Standalone canonical identity / shared profile API for the four-plane identity system.

**Decision:** [[ADR-004 Canonical Profile Service]] (also `vault/projects/ADR-004 Canonical Profile Service.md`)

## Boundary

- **Owns:** `person`, `identity_link`, `profile`, `app_grant`
- **Does not own:** app domain data (ledgers, claims, game progress)
- **Apps store:** `person_id` FK only; call `/v1/profile` for shared attributes

This is a **service**, not a library for data. Token-validation helpers may be shared as a package; the Postgres schema must not be embedded in any app.

## Layout

```
services/profile/
├── README.md
├── schema/
│   ├── 001_init.sql           # four tables
│   └── profile.schema.json    # /v1/profile response
└── specs/
    └── linking-rules.md       # resolve / create / explicit link
```

## Build order

1. Apply `schema/001_init.sql` (Neon/Supabase free-tier → self-host later)
2. Implement linking per `specs/linking-rules.md`
3. Expose `/v1/profile` (+ resolve / links)
4. Migrate LedgerLens → `person_id`
5. Shared middleware; roll other apps

## Related

- ADR-0003 — roles, federation, assurance floors
- Authentik — audit system-of-record (emit link/person events)
- App `domain/profile/` — still per-app domain prefs; not this service
