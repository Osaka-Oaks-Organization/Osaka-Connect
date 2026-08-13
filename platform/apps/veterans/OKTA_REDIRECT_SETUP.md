# ✅ Okta Login → Staff Dashboard Setup

## What Was Fixed

Enhanced the Okta authentication flow to properly redirect users to the **Staff Dashboard** (`/staff`) after successful login.

---

## 🔄 **How It Works Now**

### Default Behavior

After Okta login, users are redirected based on their role:

| Role      | Default Landing Page          |
| --------- | ----------------------------- |
| **admin** | `/staff` (Staff Console)      |
| **staff** | `/staff` (Staff Console)      |
| **other** | `/dashboard` (Veteran Portal) |

### Deep Link Support

If a user tries to access a protected page directly, they'll be redirected back after login:

```
User visits: /staff/shipments (not logged in)
        ↓
Redirects to: /api/auth/okta?returnTo=/staff/shipments
        ↓
Okta login flow
        ↓
Returns to: /staff/shipments ✅
```

---

## 📝 **Files Modified**

### 1. Login Route (`app/api/auth/okta/route.ts`)

**Added:**

- Captures `returnTo` parameter from URL
- Stores it securely in cookie (`vc_oauth_returnTo`)
- Validates it's a safe relative path (prevents open redirects)

```typescript
// Capture returnTo for post-login redirect
const reqUrl = new URL(req.url);
const returnTo = reqUrl.searchParams.get('returnTo');

if (returnTo && /^\/(?!\/)/.test(returnTo)) {
  res.cookies.set('vc_oauth_returnTo', returnTo, COOKIE);
}
```

### 2. Callback Route (`app/api/auth/okta/callback/route.ts`)

**Enhanced:**

- Reads `returnTo` from cookie (more secure than URL param)
- Falls back to role-based landing page if no returnTo
- Cleans up all OAuth cookies after redirect

```typescript
// Honor returnTo from cookie (stored during login initiation)
const returnTo = cookies.vc_oauth_returnTo;
const isSafePath = returnTo && /^\/(?!\/)/.test(returnTo);

const defaultLanding =
  roles.includes('admin') || roles.includes('staff') ? `${appUrl}/staff` : `${appUrl}/dashboard`;

const destination = isSafePath ? `${appUrl}${returnTo}` : defaultLanding;
```

---

## 🧪 **Testing**

### Test 1: Direct Okta Login Button

Click "Okta login" in header → Should redirect to `/staff` after login

```bash
# Visit home page
open http://localhost:3003

# Click "Okta login" button
# Complete Okta authentication
# Should land on: http://localhost:3003/staff ✅
```

### Test 2: Protected Page Deep Link

Try to access `/staff` directly → Login → Return to `/staff`

```bash
# Visit staff page (not logged in)
open http://localhost:3003/staff

# Should redirect to Okta login
# After login, should return to /staff ✅
```

### Test 3: Deep Link to Subpage

Try to access `/staff/shipments` → Login → Return to `/staff/shipments`

```bash
# Visit subpage (not logged in)
open http://localhost:3003/staff/shipments

# After Okta login, should return to /staff/shipments ✅
```

### Test 4: Security (Open Redirect Prevention)

Malicious attempt should be blocked:

```bash
# Try external redirect (should fail)
curl "http://localhost:3003/api/auth/okta?returnTo=https://evil.com"

# After login, should ignore evil.com and go to /staff ✅
```

---

## 🔐 **Security Features**

### Path Validation

Only allows relative paths starting with `/`:

```typescript
/^\/(?!\/)/.test(returnTo); // ✅ Matches: /staff, /staff/shipments
// ❌ Blocks: https://evil.com, //evil.com
```

### Cookie-Based State

`returnTo` is stored in `httpOnly` cookie instead of URL parameter, preventing:

- URL manipulation attacks
- State tampering during OAuth flow

### Cookie Cleanup

All OAuth state cookies are cleared after login:

```typescript
['vc_oauth_idp', 'vc_oauth_state', 'vc_oauth_nonce', 'vc_oauth_verifier', 'vc_oauth_returnTo'];
```

---

## 📊 **User Flow Diagram**

```
┌─────────────────────────────────────────────────────────┐
│ User clicks "Okta login" or visits protected page       │
└─────────────────────┬───────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────┐
│ /api/auth/okta?returnTo=/staff/shipments               │
│ • Generate PKCE verifier + challenge                    │
│ • Create state + nonce                                  │
│ • Store returnTo in cookie 🍪                          │
└─────────────────────┬───────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────┐
│ Redirect to Okta authorize URL                          │
│ https://login.osakaoaks.org/oauth2/default/v1/authorize│
└─────────────────────┬───────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────┐
│ User authenticates with Okta                            │
│ • Username + password                                   │
│ • MFA if configured                                     │
└─────────────────────┬───────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────┐
│ Okta redirects to /api/auth/okta/callback?code=xxx     │
└─────────────────────┬───────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────┐
│ Callback validates & exchanges code                     │
│ • Verify state matches cookie                           │
│ • Exchange code for ID token                            │
│ • Verify JWT signature                                  │
│ • Extract claims (email, groups)                        │
│ • Map groups to roles (VC-Staff → staff)                │
└─────────────────────┬───────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────┐
│ Create session & determine redirect                     │
│ • Read returnTo from cookie                             │
│ • If safe: redirect to returnTo                         │
│ • Else: redirect based on role                          │
│   - admin/staff → /staff                                │
│   - other → /dashboard                                  │
└─────────────────────┬───────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────┐
│ User lands on Staff Dashboard ✅                        │
│ /staff with session cookie set                          │
└─────────────────────────────────────────────────────────┘
```

---

## 🎯 **Next Steps**

### 1. Configure Okta Groups

Ensure users are assigned to the correct groups:

```bash
# In Okta Admin Console:
# Directory → Groups
# - VC-Staff (staff role)
# - VC-Admins (admin + staff roles)
```

### 2. Test the Flow

```bash
# Rebuild container
docker compose -f docker-compose.yml up -d --force-recreate

# Watch logs
docker logs -f veterans-prod

# Test login
open http://localhost:3003
# Click "Okta login"
```

### 3. Verify Staff Dashboard

After login, you should see:

- ✅ Session info (name, person_id, plane, roles)
- ✅ App memberships table
- ✅ Navigation buttons (Veteran dashboard, Shipments, Admin)

---

## 🐛 **Troubleshooting**

### Issue: Not redirecting to /staff

**Check:**

1. User has `VC-Staff` or `VC-Admins` group in Okta
2. `groups` claim is in ID token
3. Session cookie is set (check browser DevTools → Application → Cookies)

```bash
# Check session
curl -b "oo_session=YOUR_TOKEN" http://localhost:3003/api/auth/me
```

### Issue: Redirecting to wrong page

**Check:**

1. `returnTo` cookie value (should be relative path)
2. Role mapping in `src/lib/rbac.ts`

```bash
# Check logs
docker logs veterans-prod | grep -i redirect
```

### Issue: Session not persisting

**Check:**

1. `SESSION_SECRET` is set (≥32 chars)
2. Cookie domain matches your hostname

```bash
# Verify env
docker exec veterans-prod env | grep SESSION_SECRET
```

---

## ✅ **Success Checklist**

- [x] Okta callback redirects to `/staff` by default
- [x] Deep links preserve `returnTo` parameter
- [x] Open redirect attacks are prevented
- [x] OAuth state cookies are cleaned up
- [ ] Test with actual Okta account
- [ ] Verify group-to-role mapping
- [ ] Check session persistence across pages

---

## 📚 **Related Documentation**

- **Okta Setup:** `OKTA_SECRET_SETUP.md`
- **Staff Dashboard:** `/app/staff/page.tsx`
- **RBAC Config:** `/src/lib/rbac.ts`
- **Session System:** `/src/infra/session.ts`

---

**Login flow is ready!** 🎉 Test with a real Okta account to verify the redirect works as expected.
