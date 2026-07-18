# Veterans Auth API

The ONLY backend in the repo.

## Endpoints

- `/api/auth/login.gov` - login.gov OIDC
- `/api/auth/id.me` - ID.me OIDC  
- `/api/auth/callback` - OAuth callback handler

## IAL2 Compliance

This app requires Identity Assurance Level 2 (IAL2) authentication.

See: `packages/auth-federal/` for implementation.
