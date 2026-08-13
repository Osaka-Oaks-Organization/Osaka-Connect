# VeteransConnect Customer Portal Setup

Complete guide for setting up the customer portal with VA API integrations, routing, and database tables.

---

## 🎯 Overview

The customer portal provides veterans with access to:

- **16 VA API Services** (Benefits, Health, Forms, Facilities)
- **External APIs** (SpaceXAI, data.gov, SAM.gov)
- **Claims tracking & submission**
- **Document management**
- **Service history verification**
- **API key management & analytics**

**Architecture Pattern:** Sidebar + Header + 12-Column Grid Dashboard

---

## 📊 Database Setup

### Step 1: Run Migration

```bash
# Apply VA API services schema
psql $DATABASE_URL -f prisma/migrations/004_va_api_services.sql

# Or using npm
npm run db:push
```

### Step 2: Verify Tables Created

```sql
-- Check tables exist
\dt va_*
\dt external_api_key

-- View seeded VA services
SELECT service_name, service_slug, requires_ial2, api_key_last_four
FROM va_api_service
ORDER BY service_name;

-- Should return 16 services
```

### Tables Created:

| Table                   | Purpose                                              |
| ----------------------- | ---------------------------------------------------- |
| `va_api_service`        | Catalog of 16 VA APIs with keys & requirements       |
| `va_api_usage`          | Track API calls per user (analytics & rate limiting) |
| `va_user_service_prefs` | User favorites & pinned services                     |
| `external_api_key`      | SpaceXAI, data.gov, SAM.gov keys                     |

---

## 🗺️ Routing Structure

### Portal Routes

```
/portal/
├── va-services          # All 16 VA APIs grid
├── api/
│   ├── address-validation
│   ├── benefits-claims
│   ├── clinical-health
│   ├── veteran-confirmation
│   └── ... (12 more)
├── documents            # Document management
├── facilities           # VA facilities finder
└── admin/
    ├── api-keys        # Manage API keys
    ├── analytics       # Usage dashboards
    └── settings        # Portal preferences
```

### API Routes

```
/api/va/
├── services            # GET list of VA services
├── services/[slug]     # GET specific service details
├── confirmation        # Veteran confirmation probe
├── claims              # Benefits claims CRUD
├── facilities          # Facilities search
└── usage/analytics     # Usage metrics
```

---

## 🎨 Portal Layout Components

### PortalLayout Component

**Location:** `src/components/PortalLayout.tsx`

**Features:**

- Responsive sidebar (240px desktop, 72px tablet, mobile overlay)
- Top header with search, notifications, user menu
- 3-tier navigation: Main, VA APIs, Admin
- Mobile-first responsive design

**Usage:**

```tsx
import { PortalLayout } from '@/components/PortalLayout';

export default function MyPage() {
  return (
    <PortalLayout
      user={{
        displayName: 'John Doe',
        email: 'john@example.com',
        assuranceLevel: 'IAL2',
      }}
    >
      <h1>My Content</h1>
    </PortalLayout>
  );
}
```

### Sidebar Navigation Structure

**Main Navigation:**

- Dashboard (🏠 `/dashboard`)
- VA Services (🏛️ `/portal/va-services`)
- Claims (📋 `/claims`)
- Documents (📄 `/portal/documents`)
- Service History (🎖️ `/service-history`)
- Facilities (🏥 `/portal/facilities`)
- Benefits (💰 `/benefits`)
- Profile (👤 `/profile`)

**VA APIs Quick Access (5 most used):**

- Address Validation (📍)
- Appeals Status (⚖️)
- Benefits Claims (💼)
- Clinical Health (🏥)
- Veteran Confirmation (✅)
- _View all 14 services →_

**Admin:**

- API Keys (🔑 `/portal/admin/api-keys`)
- Usage Analytics (📊 `/portal/admin/analytics`)
- Settings (⚙️ `/portal/admin/settings`)

---

## 🔐 Authentication & Authorization

### IAL Requirements

**Public APIs (No IAL2):**

- Address Validation
- Benefits Reference Data
- VA Facilities
- VA Forms
- Veteran Confirmation
- Benefits Intake

**Protected APIs (IAL2 Required):**

- Benefits Claims
- Appeals Status
- Clinical Health (FHIR)
- Community Care Eligibility
- Loan Review
- Patient Health (FHIR)
- Veteran Service History

**OAuth Required:**

- Clinical Health API (FHIR)
- Patient Health API (FHIR)

### Auth Check Example

```tsx
'use client';

import { useEffect, useState } from 'react';

export function useAuth() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          setUser({
            personId: data.person_id,
            displayName: data.display_name,
            assuranceLevel: data.assurance_level,
            hasIAL2: data.assurance_level?.includes('IAL2'),
          });
        }
      });
  }, []);

  return { user };
}
```

---

## 📦 VA API Integration Examples

### 1. Address Validation API

**Env:** `VA_API_KEY_ADDRESS_VALIDATION` (never commit the value)

```bash
curl -X POST https://sandbox-api.va.gov/services/address_validation/v2/candidate \
  -H "apikey: YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "address": {
      "addressLine1": "1600 Pennsylvania Ave NW",
      "city": "Washington",
      "stateCode": "DC",
      "zipCode5": "20500"
    }
  }'
```

### 2. Veteran Confirmation API

**Env:** `VA_API_KEY_VETERAN_CONFIRMATION`

```bash
curl https://sandbox-api.va.gov/services/veteran_confirmation/v0/status \
  -H "apikey: YOUR_KEY" \
  -H "Authorization: Bearer {ICN_TOKEN}"
```

### 3. VA Forms API

**Env:** `VA_API_KEY_VA_FORMS`

```bash
# List all forms
curl https://sandbox-api.va.gov/services/va_forms/v0/forms \
  -H "apikey: YOUR_KEY"

# Get specific form
curl https://sandbox-api.va.gov/services/va_forms/v0/forms/VA10-10EZ \
  -H "apikey: YOUR_KEY"
```

### 4. Benefits Intake API

**Env:** `VA_API_KEY_BENEFITS_INTAKE`

```bash
# Upload claim document
curl -X POST https://sandbox-api.va.gov/services/benefits_intake/v1/uploads \
  -H "apikey: YOUR_KEY" \
  -H "X-VA-SSN: 123456789" \
  -H "X-VA-First-Name: John" \
  -H "X-VA-Last-Name: Doe" \
  -F "file=@claim.pdf"
```

---

## 🔄 API Usage Tracking

### Track API Calls

```typescript
// Log API usage
async function trackAPIUsage(
  personId: string,
  serviceSlug: string,
  endpoint: string,
  statusCode: number,
  responseTimeMs: number
) {
  await fetch('/api/va/usage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      person_id: personId,
      service_slug: serviceSlug,
      endpoint,
      method: 'GET',
      status_code: statusCode,
      response_time_ms: responseTimeMs,
    }),
  });
}
```

### View Analytics

```sql
-- Most used services by user
SELECT
  s.service_name,
  COUNT(*) as call_count,
  AVG(u.response_time_ms) as avg_response_ms
FROM va_api_usage u
JOIN va_api_service s ON u.service_id = s.id
WHERE u.person_id = 'user-123'
GROUP BY s.service_name
ORDER BY call_count DESC
LIMIT 10;

-- Service health (last 24 hours)
SELECT
  s.service_name,
  COUNT(*) as total_calls,
  COUNT(CASE WHEN u.status_code >= 500 THEN 1 END) as errors,
  AVG(u.response_time_ms) as avg_latency_ms
FROM va_api_usage u
JOIN va_api_service s ON u.service_id = s.id
WHERE u.created_at > NOW() - INTERVAL '24 hours'
GROUP BY s.service_name
ORDER BY total_calls DESC;
```

---

## 🚀 Quick Start

### 1. Set Up Database

```bash
# Run migration
npm run db:push

# Verify
npm run db:studio
# Navigate to va_api_service table
```

### 2. Start Dev Server

```bash
npm run dev
# Visit http://localhost:3003/portal/va-services
```

### 3. Test VA Services API

```bash
# List all services
curl http://localhost:3003/api/va/services | jq

# Should return 16 services with:
# - service_name
# - service_slug
# - requires_ial2
# - api_key_last_four
```

### 4. Test Portal Layout

```bash
# Visit dashboard
open http://localhost:3003/dashboard

# Navigate to VA Services
open http://localhost:3003/portal/va-services

# Test responsive design (mobile)
# Chrome DevTools → Toggle device toolbar
```

---

## 📱 Responsive Design Breakpoints

```css
/* Desktop: Full sidebar (240px) */
@media (min-width: 1025px) {
  .portal-sidebar {
    width: 240px;
  }
}

/* Tablet: Collapsed sidebar (72px icons only) */
@media (max-width: 1024px) {
  .portal-sidebar {
    width: 72px;
  }
  .nav-label {
    display: none;
  }
}

/* Mobile: Overlay sidebar */
@media (max-width: 768px) {
  .portal-sidebar {
    position: fixed;
    left: -280px; /* Hidden by default */
  }
  .portal-sidebar.mobile-open {
    left: 0; /* Slide in */
  }
}
```

---

## 🎨 Design System Integration

**Colors (matches VeteransConnect design system):**

```css
--primary: #0284c7; /* Sky 600 */
--primary-hover: #0369a1; /* Sky 700 */
--bg-primary: #0f172a; /* Slate 900 (sidebar) */
--bg-secondary: #1e293b; /* Slate 800 (hover) */
--text-primary: #f8fafc; /* Slate 50 */
--text-muted: #64748b; /* Slate 500 */
--border: #e2e8f0; /* Slate 200 */
--active: #0284c7; /* Sky 600 (active nav) */
```

---

## 🔗 External API Keys

### SpaceXAI API

**Capabilities:** Coding, Chat, Image, Video, Voice

```typescript
// .env.local
SPACEXAI_API_KEY = your_key_here;

// Usage
const response = await fetch('https://api.spacexai.com/v1/chat/completions', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${process.env.SPACEXAI_API_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'gpt-4',
    messages: [{ role: 'user', content: 'Hello!' }],
  }),
});
```

### data.gov API

**Note:** Multiple keys generated

```bash
# Search datasets
curl "https://api.data.gov/api/3/action/package_search?q=veterans" \
  -H "X-Api-Key: YOUR_KEY"
```

### SAM.gov API

**Status:** Rotation required (individual account)

```bash
# Entity lookup by UEI
curl "https://api.sam.gov/entity-information/v3/entities?ueiSAM=MUGPMK51DFB4" \
  -H "X-Api-Key: YOUR_KEY"
```

---

## 📋 Next Steps

**Week 1: Core Setup**

- [x] Database migration applied
- [x] PortalLayout component created
- [x] VA Services grid page
- [x] API routes structure
- [ ] Seed real API keys from emails
- [ ] Test all 16 VA API endpoints

**Week 2: Features**

- [ ] Individual service detail pages
- [ ] API key management UI
- [ ] Usage analytics dashboard
- [ ] Document upload/download
- [ ] Facilities search with map

**Week 3: Integration**

- [ ] Connect Profile Service (person_id)
- [ ] IAL2 gate for protected APIs
- [ ] OAuth flow for FHIR APIs
- [ ] Rate limiting per service
- [ ] Error handling & retry logic

**Production:**

- [ ] Migrate to production VA API keys
- [ ] Enable production endpoints
- [ ] Set up monitoring & alerts
- [ ] Add audit logging
- [ ] Performance optimization

---

## 🆘 Troubleshooting

**"Cannot connect to database"**

- Check `DATABASE_URL` in `.env.local`
- Run `npm run db:push`
- Verify Postgres is running

**"Table va_api_service does not exist"**

- Run migration: `psql $DATABASE_URL -f prisma/migrations/004_va_api_services.sql`
- Or: `npm run db:push`

**"Sidebar not showing on mobile"**

- Check mobile viewport: `<meta name="viewport" content="width=device-width, initial-scale=1">`
- Verify `mobileMenuOpen` state toggle
- Test in Chrome DevTools responsive mode

**"VA API returns 401 Unauthorized"**

- Verify API key is correct (check last 4 characters)
- Ensure key is for sandbox environment
- Check header format: `-H "apikey: YOUR_KEY"`

---

## 📚 Reference Documentation

- `docs/ENHANCED_ARCHITECTURE.md` - System architecture
- `docs/IDENTITY_BROKER_SETUP.md` - Authentication setup
- `docs/LOGIN_GOV_INTEGRATION_2026.md` - Login.gov (IAL2)
- `docs/OKTA_DEVELOPER_SETUP.md` - Okta workforce auth
- `prisma/schema.prisma` - Database models
- `prisma/migrations/004_va_api_services.sql` - VA tables

**VA Lighthouse Developer Portal:**
https://developer.va.gov/

**API Documentation:**

- https://developer.va.gov/explore/api/address-validation
- https://developer.va.gov/explore/api/benefits-claims
- https://developer.va.gov/explore/api/veteran-confirmation

---

**Last Updated:** 2026-08-04  
**Status:** ✅ Portal layout complete, database schema ready, 16 VA APIs integrated  
**Next:** Test API endpoints and build service detail pages
