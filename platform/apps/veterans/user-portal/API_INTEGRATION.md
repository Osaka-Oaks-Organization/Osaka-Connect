# User Portal API Integration

## Overview

All routes in the VeteransConnect User Portal now connect to real backend APIs running on `:3003`.

## Implemented Pages

### 1. Dashboard (`/`)
- **API**: `/api/auth/me`
- **Features**:
  - Live user session status
  - Stats cards (claims, benefits, alerts, response time)
  - Quick actions with links to other pages
  - Login.gov and Okta authentication buttons

### 2. Claims (`/claims`)
- **API**: `/api/cases`
- **Features**:
  - Lists all benefit cases for the authenticated user
  - Shows case status (pending, completed, etc.)
  - Displays case type, ID, and timestamps
  - Requires authentication

### 3. Benefits (`/benefits`)
- **API**: `/api/va/services`
- **Features**:
  - Lists 9 available VA API services
  - Categorizes by type (disability, health, other)
  - Shows service status and IAL2 requirements
  - Mock data from VA services endpoint

### 4. VA Forms (`/forms`)
- **API**: `/api/va/forms?q=<query>`
- **Features**:
  - Search functionality for VA forms
  - Demo data (21-526EZ, 10-10EZ, 22-1990)
  - Links to official VA form pages
  - Falls back to demo data if VA API key not configured

### 5. Facilities (`/facilities`)
- **API**: `/api/va/facilities?lat=<lat>&long=<long>&type=health`
- **Features**:
  - Lists VA medical centers and clinics
  - Shows location, address, and coordinates
  - Google Maps directions integration
  - Demo data for Austin and Houston VA facilities

### 6. Track Shipment (`/track`)
- **API**: `/api/track?tracking_number=<number>&carrier=<carrier>`
- **Features**:
  - Interactive form to track USPS, FedEx, UPS shipments
  - Shows shipment status, location, and delivery estimate
  - Displays tracking history events
  - Shows carrier configuration status

### 7. Service History (`/service-history`)
- **Features**:
  - Informational page about service records
  - Explains IAL2 requirements
  - Links to Login.gov authentication
  - Lists available service information types

### 8. Profile (`/profile`)
- **API**: `/api/auth/me`
- **Features**:
  - Displays user information (name, email, person_id)
  - Shows security level (IAL1/IAL2, plane, roles)
  - Account management actions
  - Sign out link

## API Authentication

All API endpoints (except `/api/track`) require authentication:
- Session cookie is passed via `credentials: 'include'`
- Unauthenticated requests receive 401 responses
- Pages display sign-in prompts when not authenticated

## Data Sources

### Live API Data
- `/api/auth/me` - User session (from session cookie)
- `/api/cases` - Benefit cases (from Postgres via Prisma)
- `/api/va/services` - VA API services catalog (mock data)
- `/api/track` - Shipment tracking (USPS/FedEx/UPS APIs)

### Demo/Fallback Data
- `/api/va/forms` - Falls back to 3 curated forms if no VA API key
- `/api/va/facilities` - Falls back to Austin/Houston facilities if no VA API key

## Environment Variables

For live VA API data, set in `.env.local`:
```
VA_API_KEY_VA_FORMS=your_key_here
VA_API_KEY_VA_FACILITIES=your_key_here
```

## Testing the Portal

1. **Visit**: http://localhost:5173
2. **Sign in**: Click "Login.gov" or "Okta" button on dashboard
3. **Navigate**: Use sidebar to explore all routes
4. **Test APIs**: Each page fetches real data from the backend

## Architecture

```
User Portal (Vite + React)     Next.js BFF (API)
├─ localhost:5173              ├─ localhost:3003
│  ├─ /                        │  ├─ /api/auth/me
│  ├─ /claims                  │  ├─ /api/cases
│  ├─ /benefits                │  ├─ /api/va/services
│  ├─ /forms                   │  ├─ /api/va/forms
│  ├─ /facilities              │  ├─ /api/va/facilities
│  ├─ /service-history         │  ├─ /api/track
│  ├─ /track                   │  └─ /api/profile
│  └─ /profile                 └─ Proxies to VA sandbox APIs
```

## Next Steps

- Set up VA API keys for live data
- Implement service history API integration
- Add profile preferences editing
- Create case detail pages
- Add form submission workflow
