# Okta User Landing Pages Setup

## Overview

This document explains the landing page and dashboard configuration for users authenticating via Okta.

## Architecture

### User Types & Landing Pages

| User Type           | Okta Groups | Default Landing Page          | Alternative                   |
| ------------------- | ----------- | ----------------------------- | ----------------------------- |
| **Admin**           | `vc-admin`  | `/workforce` (internal)       | External Okta admin dashboard |
| **Staff**           | `vc-staff`  | `/workforce` (internal)       | External Okta user dashboard  |
| **Veteran/Citizen** | (none)      | `/dashboard` (veteran portal) | N/A                           |

### Pages Created

1. **`/workforce`** - Internal workforce portal for staff and admins
   - Quick links to Staff Console and Admin Console
   - Links to external Okta dashboards
   - Session and role information
   - Profile management

2. **`/dashboard`** - Veteran portal (already existed)
   - VA services (claims, benefits, forms, facilities)
   - Service history and eligibility
   - Profile and preferences

3. **`/okta-dashboard`** - Bridge page for external redirects
   - Sets session cookie before redirecting to external Okta
   - Used when `OKTA_EXTERNAL_REDIRECT=true`

---

## Configuration

### Environment Variables

#### `OKTA_EXTERNAL_REDIRECT`

Controls whether workforce users (admin/staff) are redirected to external Okta dashboards or internal workforce portal.

**Default:** `false` (internal workforce portal)

```bash
# Send workforce users to internal portal (default)
OKTA_EXTERNAL_REDIRECT=false

# Send workforce users to external Okta dashboard
OKTA_EXTERNAL_REDIRECT=true
```

#### Location

- **docker-compose.yml** (line 29):

  ```yaml
  - OKTA_EXTERNAL_REDIRECT=${OKTA_EXTERNAL_REDIRECT:-false}
  ```

- **.env.local** (optional override):
  ```bash
  OKTA_EXTERNAL_REDIRECT=true
  ```

---

## Redirect Logic

### In `app/api/auth/okta/callback/route.ts` (lines 148-167)

```typescript
const useExternalOkta = process.env.OKTA_EXTERNAL_REDIRECT === 'true';
const isWorkforce = roles.includes('admin') || roles.includes('staff');

let defaultLanding: string;
if (isWorkforce && useExternalOkta) {
  // External Okta dashboard via bridge page
  const oktaDashboardUrl = 'https://login.osakaoaks.org/app/UserHome?fromAdmin=true';
  defaultLanding = `${appUrl}/okta-dashboard?redirect=${encodeURIComponent(oktaDashboardUrl)}`;
} else if (isWorkforce) {
  // Internal workforce portal
  defaultLanding = `${appUrl}/workforce`;
} else {
  // Regular users (veterans/citizens)
  defaultLanding = `${appUrl}/dashboard`;
}
```

---

## Testing

### Test Internal Workforce Portal (Default)

```bash
# 1. Ensure OKTA_EXTERNAL_REDIRECT is false or not set
docker exec veterans-prod printenv OKTA_EXTERNAL_REDIRECT
# Should output: false (or empty)

# 2. Clear session
curl -s http://localhost:3003/api/auth/logout

# 3. Login
open http://localhost:3003/api/auth/okta

# 4. After login, you should land at:
# http://localhost:3003/workforce

# 5. Verify session
curl -s http://localhost:3003/api/auth/me | jq
```

**Expected landing page:** `http://localhost:3003/workforce`

### Test External Okta Dashboard

```bash
# 1. Set environment variable
export OKTA_EXTERNAL_REDIRECT=true

# 2. Rebuild container
docker compose up --build -d

# 3. Wait for healthy status
docker ps | grep veterans-prod

# 4. Clear session
curl -s http://localhost:3003/api/auth/logout

# 5. Login
open http://localhost:3003/api/auth/okta

# 6. After login, you should:
#    - Briefly see: http://localhost:3003/okta-dashboard?redirect=...
#    - Then redirect to: https://login.osakaoaks.org/app/UserHome?fromAdmin=true

# 7. Verify session (from command line, session cookie won't be on Okta domain)
curl -s http://localhost:3003/api/auth/me | jq
```

**Expected landing page:** `https://login.osakaoaks.org/app/UserHome?fromAdmin=true`

---

## Workforce Portal Features

### Pages Accessible from `/workforce`

#### For Staff & Admin:

- **Staff Console** (`/staff`) - Manage veteran cases and support
- **Okta Dashboard** (external) - Access all Okta apps
- **My Profile** (`/profile`) - Personal settings

#### Admin Only:

- **Admin Console** (`/admin`) - User and system management
- **Okta Admin** (external) - Okta administration

### UI Components

The workforce page displays:

- Welcome banner with user name and role
- Status cards showing:
  - Identity Provider (Okta)
  - Access Level (Admin/Staff/User)
  - Authorization Plane (workforce)
- Quick action cards (role-filtered)
- Information about the workforce portal

---

## Okta App Configuration

### Recommended Settings

**In Okta Admin Console:**

1. **Sign-in redirect URIs:**

   ```
   http://localhost:3003/api/auth/okta/callback
   https://yourdomain.com/api/auth/okta/callback
   ```

2. **Sign-out redirect URIs:**

   ```
   http://localhost:3003/
   https://yourdomain.com/
   ```

3. **Initiate login URI:**

   ```
   http://localhost:3003/api/auth/okta
   ```

   OR leave blank (app will handle it)

4. **Groups Claim:**
   - Type: Filter
   - Claim name: `groups`
   - Filter: `Matches regex`
   - Value: `.*` (all groups)
   - Include in: ID Token (Always)

---

## Group → Role Mapping

### In `src/lib/auth-okta.ts` (lines 117-134)

Okta groups are mapped to app roles:

| Okta Group Pattern   | App Role | Access                 |
| -------------------- | -------- | ---------------------- |
| Contains `vc-admin`  | `admin`  | Full access            |
| Contains `sys-admin` | `admin`  | Full access            |
| Equals `admin`       | `admin`  | Full access            |
| Ends with `-admin`   | `admin`  | Full access            |
| Contains `vc-staff`  | `staff`  | Staff access           |
| Contains `staff`     | `staff`  | Staff access           |
| Contains `support`   | `staff`  | Staff access           |
| (default)            | `user`   | Veteran/citizen access |

**Note:** Admins automatically inherit staff and user roles.

---

## Troubleshooting

### Issue: Redirects to Wrong Page

**Check redirect configuration:**

```bash
docker exec veterans-prod printenv OKTA_EXTERNAL_REDIRECT
```

**Update if needed:**

```bash
export OKTA_EXTERNAL_REDIRECT=false  # or true
docker compose up --build -d
```

### Issue: Access Denied at `/workforce`

**Check user roles:**

```bash
curl -s http://localhost:3003/api/auth/me | jq '.roles'
```

**Expected output for workforce access:**

```json
["staff", "user"]  // For staff
["admin", "staff", "user"]  // For admin
```

**Fix:** Ensure user is in `vc-admin` or `vc-staff` group in Okta.

### Issue: Not Seeing All Shortcuts

Shortcuts are filtered by role. Check:

1. User has correct Okta group assignment
2. Groups claim is in ID token (check Okta app settings)
3. Role normalization is working (check logs)

```bash
docker logs veterans-prod --tail 50 | grep -i "group\|role"
```

---

## Summary

✅ **Created:**

- `/workforce` - Internal workforce portal
- `/dashboard` - Veteran portal (already existed)
- Configurable redirect logic via `OKTA_EXTERNAL_REDIRECT`

✅ **Configured:**

- Role-based landing pages
- External Okta dashboard option
- Group-to-role mapping

✅ **Tested:**

- Internal workforce portal (default)
- External Okta dashboard (optional)
- Session management
- Role-based access control

---

## Quick Reference

```bash
# Check configuration
docker exec veterans-prod printenv | grep -E "OKTA_|SESSION_"

# Test internal workforce portal
export OKTA_EXTERNAL_REDIRECT=false
docker compose up --build -d

# Test external Okta dashboard
export OKTA_EXTERNAL_REDIRECT=true
docker compose up --build -d

# Verify session
curl -s http://localhost:3003/api/auth/me | jq

# Check logs
docker logs veterans-prod --tail 50
```

**Default behavior:** Workforce users land on `/workforce` (internal portal)

**To change:** Set `OKTA_EXTERNAL_REDIRECT=true` for external Okta dashboards
