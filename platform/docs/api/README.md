# API Documentation

## Veterans Auth API

The only backend API in the monorepo.

### Endpoints

#### POST /api/auth/login.gov
Initiates login.gov OIDC flow

#### POST /api/auth/id.me
Initiates ID.me OIDC flow

#### GET /api/auth/callback
OAuth callback handler

### Authentication

All endpoints require HTTPS.
Production requires IAL2 identity verification.

### Rate Limiting

- 10 requests per minute per IP
- 100 requests per hour per user

See `apps/veterans/api/` for implementation.
