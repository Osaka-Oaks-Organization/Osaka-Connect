# Backend Integration - Quick Reference

## 🎯 Core Concept

**Every app gets a `person_id` from Profile Service. Use it for everything.**

```
┌────────────┐
│  Frontend  │ → Login with IdP (LINE/Okta/Login.gov)
└─────┬──────┘
      │
      ▼
┌─────────────────┐
│ Profile Service │ → Returns person_id
└─────┬───────────┘
      │
      ▼
┌────────────┐
│  Your App  │ → Store person_id, never PII
└────────────┘
```

---

## 🔄 Integration Flow (5 Steps)

### Step 1: User Clicks Login

```tsx
// In your frontend
function LoginButton() {
  const handleLogin = () => {
    window.location.href = 
      `${PROFILE_SERVICE_URL}/auth/line/login`;  // or /okta/login or /login.gov/login
  };
  
  return <button onClick={handleLogin}>Login</button>;
}
```

### Step 2: Profile Service Handles OAuth

Profile Service automatically:
- Redirects to IdP (LINE/Okta/Login.gov)
- User authenticates
- Exchange code for tokens
- Resolve/create person record
- Redirects back to your app with `person_id`

### Step 3: Store person_id

```tsx
// apps/your-app/src/pages/auth/callback.tsx
function CallbackPage() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const personId = params.get('person_id');
    
    // Store it!
    sessionStorage.setItem('person_id', personId);
    
    router.push('/dashboard');
  }, []);
}
```

### Step 4: Use person_id in All Requests

```typescript
// Frontend
const personId = sessionStorage.getItem('person_id');

await fetch('/api/your-endpoint', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Person-Id': personId,  // ← Send it
  },
  body: JSON.stringify({ your: 'data' }),
});
```

### Step 5: Backend Uses person_id

```typescript
// Backend API route
export default async function handler(req, res) {
  const personId = req.headers['x-person-id'];
  
  // Store in your DB with person_id
  await db.query(
    'INSERT INTO your_table (person_id, data) VALUES ($1, $2)',
    [personId, req.body.data]
  );
  
  res.json({ success: true });
}
```

---

## 📡 Profile Service API

### Main Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/v1/resolve` | Create/get person from IdP |
| GET | `/v1/profile/:id` | Get profile by person_id |
| PATCH | `/v1/profile/:id` | Update profile |
| GET | `/auth/line/login` | Start LINE OAuth |
| GET | `/auth/okta/login` | Start Okta OAuth |
| GET | `/auth/login.gov/login` | Start Login.gov OAuth |

### Quick Example: Resolve Identity

```bash
curl -X POST http://localhost:3100/v1/resolve \
  -H "Content-Type: application/json" \
  -d '{
    "idp": "line",
    "external_sub": "U1234567890",
    "assurance_level": "IAL1",
    "display_name": "Test User"
  }'

# Returns:
# {
#   "person_id": "550e8400-e29b-41d4-a716-446655440000",
#   "profile": { "display_name": "Test User", ... }
# }
```

---

## 🗄️ Database Pattern

### ❌ DON'T Store PII in Apps

```sql
-- BAD - Don't do this!
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email VARCHAR(255),      -- ❌ NO
  phone VARCHAR(20),       -- ❌ NO
  name VARCHAR(100)        -- ❌ NO
);
```

### ✅ DO Store person_id References

```sql
-- GOOD - Do this!
CREATE TABLE your_app_data (
  id UUID PRIMARY KEY,
  person_id UUID NOT NULL,  -- ✅ YES - reference to Profile Service
  your_data TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_person ON your_app_data(person_id);
```

---

## 🔐 Authentication by App

### Nihongo (LINE - Consumer Plane)

```tsx
// Use LIFF SDK
import { initializeLiff, getLiffProfile } from '@/lib/liff';

await initializeLiff();
const profile = await getLiffProfile();

// Sync with Profile Service
const response = await fetch(`${PROFILE_SERVICE_URL}/v1/resolve`, {
  method: 'POST',
  body: JSON.stringify({
    idp: 'line',
    external_sub: profile.userId,
    assurance_level: 'IAL1',
  }),
});

const { person_id } = await response.json();
sessionStorage.setItem('person_id', person_id);
```

### VC-Staff (Okta - Workforce Plane)

```tsx
// Redirect to Okta login
window.location.href = `${PROFILE_SERVICE_URL}/auth/okta/login`;

// Profile Service handles everything
// Redirects back to /auth/callback?person_id=...&roles=[...]

// Store it
sessionStorage.setItem('person_id', personId);
sessionStorage.setItem('user_roles', JSON.stringify(roles));
```

### LedgerLens (Login.gov - Veteran Plane)

```tsx
// Redirect to Login.gov
window.location.href = `${PROFILE_SERVICE_URL}/auth/login.gov/login`;

// Profile Service handles IAL2 verification
// Redirects back to /auth/callback?person_id=...

// Store it
sessionStorage.setItem('person_id', personId);

// Assurance level is "high" - can call VA APIs
```

---

## 🚀 Quick Start Commands

```bash
# 1. Start Profile Service
cd services/profile
pnpm dev  # → localhost:3100

# 2. Start your app
cd apps/your-app
pnpm dev  # → localhost:3000

# 3. Test login flow
# Open http://localhost:3000
# Click login button
# Should redirect to Profile Service → IdP → back to app

# 4. Check sessionStorage
# In browser console:
sessionStorage.getItem('person_id')
# Should show UUID
```

---

## 📦 Profile Service Client (Use This!)

```typescript
// packages/profile-client/src/index.ts (already created)
import { ProfileServiceClient } from '@platform/profile-client';

const client = new ProfileServiceClient({
  baseUrl: process.env.PROFILE_SERVICE_URL,
});

// Resolve identity
const result = await client.resolve({
  idp: 'line',
  external_sub: 'U1234567890',
  assurance_level: 'IAL1',
});

// Get profile
const profile = await client.getProfile(result.person_id);

// Update profile
await client.updateProfile(result.person_id, {
  display_name: 'New Name',
  locale: 'ja',
});
```

---

## 🔍 Debugging

### Check if Profile Service is Running

```bash
curl http://localhost:3100/health
# Should return: {"ok":true,"service":"profile"}
```

### Check person_id is Stored

```javascript
// In browser console
console.log(sessionStorage.getItem('person_id'));
```

### Check Database

```sql
-- In Profile Service database
SELECT * FROM person ORDER BY created_at DESC LIMIT 1;
SELECT * FROM identity_link ORDER BY created_at DESC LIMIT 1;
SELECT * FROM profile ORDER BY updated_at DESC LIMIT 1;
```

---

## 🎯 Key Rules

1. **Never store email, phone, or name in app databases**
   - Only store `person_id`

2. **Always send person_id with requests**
   - Use header: `X-Person-Id: {uuid}`

3. **Check assurance level for VA APIs**
   - Need `high` or `very_high` for VA API access

4. **Use OAuth redirects, not direct API calls**
   - Frontend → Profile Service → IdP → back to app

5. **Store minimal data in sessionStorage**
   - `person_id` (required)
   - `user_roles` (if using Okta)
   - `user_profile` (optional, for display)

---

## 📚 Full Guides

- `BACKEND-INTEGRATION.md` - Complete integration guide (this is THE guide)
- `DEPLOYMENT.md` - Deploy to Vercel/Firebase/Railway
- `LINE-SETUP.md` - LINE Developers Console setup
- `OKTA-SETUP.md` - Okta configuration
- `INTEGRATION-GUIDE.md` - Original VA API guide

---

## 🆘 Common Issues

### "person_id is null"
- Check if login redirect worked
- Check sessionStorage in browser
- Check Profile Service logs

### "CORS error"
- Profile Service must allow your app's origin
- Add to CORS config in Profile Service

### "Assurance level too low"
- LINE = `low`
- Okta = `medium`
- Login.gov IAL2 = `high`
- Need `high` for VA APIs

### "Cannot read properties of null"
- Check if user is logged in before accessing person_id
- Add null checks: `if (!personId) return;`

---

**That's it! You now know how to integrate any app with the Profile Service backend.**

Key takeaway: Get `person_id` from Profile Service, use it everywhere, never store PII.
