# Assign User to App via Management API

## Two Ways to Fix "Not Allowed to Access This App"

---

## ✅ **OPTION A: Manual Assignment (RECOMMENDED)**

### **Direct Link:**
```
https://integrator-6797994.okta.com/admin/app/oidc_client/instance/0oa14pikj76Hfj5gS698/tab-assignments
```

### **Steps:**
1. Click **"Assign"** button (top right)
2. Select **"Assign to People"**
3. Find user: `jarrel.spiller@osakaoaks.org`
4. Click **"Assign"** next to the user
5. Click **"Save and Go Back"**
6. Click **"Done"**

### **Verify:**
- You should see `jarrel.spiller@osakaoaks.org` in the "People" list
- Status: **Assigned**

---

## 🔧 **OPTION B: API Assignment (Using Management Token)**

### **Step 1: Create Management API Token**

1. **Go to:**
   ```
   https://integrator-6797994.okta.com/admin/access/api/tokens
   ```

2. **Click "Create token"**
   - Name: `VeteranConnect Management`
   - Click **"Create"**
   - **COPY THE TOKEN** (shown only once!)

3. **Save token securely:**
   ```bash
   # DO NOT commit this! Add to .env.local or keep in password manager
   export OKTA_API_TOKEN='your_token_here'
   export OKTA_ORG_URL='https://integrator-6797994.okta.com'
   ```

---

### **Step 2: Get Your User ID**

```bash
# Find your user ID
curl -X GET \
  -H "Authorization: SSWS $OKTA_API_TOKEN" \
  -H "Accept: application/json" \
  "$OKTA_ORG_URL/api/v1/users?q=jarrel.spiller@osakaoaks.org" \
  | jq -r '.[0].id'
```

**Example Response:**
```
00u14abcd1234XYZ
```

Save this ID for the next step.

---

### **Step 3: Assign User to App**

```bash
# Replace USER_ID with the ID from Step 2
USER_ID="00u14abcd1234XYZ"  # Your actual user ID
APP_ID="0oa14pikj76Hfj5gS698"

curl -X PUT \
  -H "Authorization: SSWS $OKTA_API_TOKEN" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  "$OKTA_ORG_URL/api/v1/apps/$APP_ID/users/$USER_ID" \
  -d '{
    "id": "'$USER_ID'",
    "scope": "USER"
  }'
```

**Expected Response:**
```json
{
  "id": "00u14abcd1234XYZ",
  "status": "ACTIVE",
  "created": "2026-08-02T12:00:00.000Z",
  ...
}
```

---

### **Step 4: Verify Assignment**

```bash
# Check if user is assigned
curl -X GET \
  -H "Authorization: SSWS $OKTA_API_TOKEN" \
  -H "Accept: application/json" \
  "$OKTA_ORG_URL/api/v1/apps/$APP_ID/users/$USER_ID"
```

Should return user details (not 404 error).

---

## 🧪 **Test Login After Assignment**

```bash
# Start dev server
npm run dev

# Open browser
open http://localhost:8090/login
```

**Expected Flow:**
1. Redirect to Okta login page ✅
2. Enter credentials: `jarrel.spiller@osakaoaks.org` ✅
3. Redirect back to `http://localhost:8090/login/callback` ✅
4. **Success!** No more "not allowed to access this app" error ✅

---

## 📋 **Complete API Reference**

### **List App Users**
```bash
curl -X GET \
  -H "Authorization: SSWS $OKTA_API_TOKEN" \
  -H "Accept: application/json" \
  "$OKTA_ORG_URL/api/v1/apps/$APP_ID/users"
```

### **Get App Details**
```bash
curl -X GET \
  -H "Authorization: SSWS $OKTA_API_TOKEN" \
  -H "Accept: application/json" \
  "$OKTA_ORG_URL/api/v1/apps/$APP_ID"
```

### **Remove User Assignment** (if needed)
```bash
curl -X DELETE \
  -H "Authorization: SSWS $OKTA_API_TOKEN" \
  "$OKTA_ORG_URL/api/v1/apps/$APP_ID/users/$USER_ID"
```

---

## 🔍 **Debugging**

### **Check Current Assignments**
```bash
curl -X GET \
  -H "Authorization: SSWS $OKTA_API_TOKEN" \
  -H "Accept: application/json" \
  "$OKTA_ORG_URL/api/v1/apps/0oa14pikj76Hfj5gS698/users" \
  | jq '.[] | {id, status, credentials}'
```

### **Check App Configuration**
```bash
curl -X GET \
  -H "Authorization: SSWS $OKTA_API_TOKEN" \
  -H "Accept: application/json" \
  "$OKTA_ORG_URL/api/v1/apps/0oa14pikj76Hfj5gS698" \
  | jq '{id, name, status, signOnMode, credentials}'
```

### **View System Log**
Go to:
```
https://integrator-6797994.okta.com/reports/system-log
```
Filter by:
- User: `jarrel.spiller@osakaoaks.org`
- App: `0oa14pikj76Hfj5gS698`

---

## 🎯 **Your Configuration**

### **Management API** (for assignment)
```bash
export OKTA_ORG_URL="https://integrator-6797994.okta.com"
export OKTA_API_TOKEN="YOUR_MANAGEMENT_TOKEN"
```

### **App OAuth Config** (already in .env.local)
```bash
VITE_OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
VITE_OKTA_CLIENT_ID=0oa14pikj76Hfj5gS698
VITE_OKTA_REDIRECT_URI=http://localhost:8090/login/callback
```

---

## ⚠️ **Security Best Practices**

1. **NEVER commit Management API token to git**
   - Keep in password manager
   - Use environment variables
   - Rotate regularly

2. **NEVER share token in chat/logs**
   - Token has full admin access
   - Can modify users, apps, policies

3. **OAuth tokens are safe to version control**
   - Client ID is public
   - No secret needed for PKCE flow

---

## 📚 **API Documentation**

- **Okta API Docs:** https://developer.okta.com/docs/reference/
- **Apps API:** https://developer.okta.com/docs/reference/api/apps/
- **Users API:** https://developer.okta.com/docs/reference/api/users/
- **App User Operations:** https://developer.okta.com/docs/reference/api/apps/#application-user-operations

---

## ✅ **Summary**

**Two Token Types:**
1. **Management API Token (SSWS)** → Assign users, configure apps
2. **OAuth/OIDC Token** → User login (automatic via PKCE)

**Your Problem:** User not assigned to app
**Solution:** Use Option A (manual) or Option B (API)
**Result:** Login works without 400 error!

🚀 **Recommended:** Use Option A (manual assignment) - it's faster and less error-prone!
