# 🔧 Fix Login.gov Redirect URI Mismatch

## The Problem

```
redirect_uri does not match registered redirect_uri
```

This means Login.gov Partner Portal doesn't have your callback URI registered.

## The Solution

### Go to Partner Portal:

https://portal.int.identitysandbox.gov/service_providers/7171

### Add the Redirect URI:

1. **Click "Edit"** button (top right)
2. **Scroll to "Redirect URIs"** section
3. **Add this URI:**
   ```
   http://localhost:3003/api/auth/login-gov/callback
   ```
4. **Click "Save"** at the bottom

### Expected Configuration:

Your Login.gov Partner Portal should have AT LEAST this redirect URI:

- ✅ `http://localhost:3003/api/auth/login-gov/callback`

Optional (for production):

- `https://veteranconnect.vercel.app/api/auth/login-gov/callback`
- `https://us-central1-veteranconnect-466f5.cloudfunctions.net/va/logingov/callback`

## After Saving:

Test again:

```bash
curl -I http://localhost:3003/api/auth/login-gov
```

Should redirect to Login.gov without error!
