# 🔒 Security Policy

> Security guidelines and best practices for the OsakaOaks Platform

**Last Updated:** 2026-07-16

---

## 🚨 Reporting Security Issues

**DO NOT** open public issues for security vulnerabilities.

Instead, email: **security@osakaoaks.org** (or use your secure channel)

Include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

---

## 🔐 Security Best Practices

### **1. Never Commit Secrets**

**NEVER commit:**
- ❌ API keys
- ❌ Secret tokens
- ❌ Passwords
- ❌ Private keys
- ❌ Service account credentials
- ❌ OAuth client secrets
- ❌ Database connection strings with credentials
- ❌ PII (Personally Identifiable Information)

### **2. Use Environment Variables**

**Store secrets in:**
- ✅ `.env.local` (gitignored)
- ✅ Vercel environment variables
- ✅ GitLab CI/CD variables
- ✅ 1Password vaults
- ✅ Firebase project settings

**Example:**
```typescript
// ❌ WRONG - Hardcoded
const apiKey = 'sk_live_abc123xyz';

// ✅ CORRECT - Environment variable
const apiKey = process.env.NEXT_PUBLIC_API_KEY;
```

---

### **3. Environment Variable Naming**

**Public (client-side):**
```bash
NEXT_PUBLIC_API_URL=https://api.example.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=my-project
```

**Private (server-side only):**
```bash
DATABASE_URL=postgresql://...
VERCEL_TOKEN=abc123
FIREBASE_ADMIN_KEY=xyz789
```

**Rule:** Only `NEXT_PUBLIC_*` variables are exposed to the browser.

---

### **4. Protected Files**

The following files are **automatically ignored** by `.gitignore`:

```
.env
.env.*
.env.local
secrets.json
credentials.json
service-account*.json
*.pem
*.key
*.crt
```

**Never commit these file types!**

---

## 🛡️ Security Checklist

### **Before Every Commit**

- [ ] No `.env` files staged
- [ ] No hardcoded secrets in code
- [ ] No PII in comments or test data
- [ ] No database dumps
- [ ] No API keys in logs
- [ ] No credentials in error messages

### **Before Creating MR**

- [ ] Run security scan
- [ ] Review all changed files
- [ ] Check for exposed secrets
- [ ] Verify `.gitignore` is working
- [ ] Test with fake credentials

### **Before Merging to Main**

- [ ] All secrets are in environment variables
- [ ] CI/CD pipeline uses GitLab secrets
- [ ] No console.log with sensitive data
- [ ] CORS configured properly
- [ ] CSP headers set
- [ ] Rate limiting enabled

---

## 🔍 Security Scanning

### **Manual Scan**

Search for potential secrets:

```bash
# Check for common secret patterns
grep -r -E "(api[_-]?key|secret|token|password)" \
  --include="*.ts" --include="*.js" --include="*.json" \
  . | grep -v node_modules

# Check for hardcoded URLs with credentials
grep -r -E "(https?://[^:]+:[^@]+@)" .

# Check for private keys
find . -name "*.pem" -o -name "*.key" -o -name "*credentials*.json"
```

### **Automated Tools** (Coming Soon)

- GitLab Secret Detection (Premium)
- Trufflehog
- git-secrets
- detect-secrets

---

## 🔐 Secrets Management

### **Development**

**Store in `.env.local`:**
```bash
# apps/nihongo/.env.local
NEXT_PUBLIC_FIREBASE_API_KEY=xxx
NEXT_PUBLIC_FIREBASE_PROJECT_ID=nihongo-dev
FIREBASE_ADMIN_SDK_KEY=xxx
```

**Load with direnv:**
```bash
# .envrc loads .env.local automatically
dotenv_if_exists .env.local
```

---

### **CI/CD (GitLab)**

**Store in GitLab CI/CD Variables:**

1. Go to: Settings → CI/CD → Variables
2. Add variable:
   - Key: `VERCEL_TOKEN`
   - Value: `[your token]`
   - **Protected:** ✅ (main branch only)
   - **Masked:** ✅ (hidden in logs)

---

### **Production (Vercel)**

**Store in Vercel Dashboard:**

```bash
# Or via CLI
vercel env add FIREBASE_ADMIN_KEY production
```

**Or pull locally:**
```bash
vercel env pull .env.local
```

---

## 🚫 What NOT to Do

### **❌ DON'T: Commit .env files**
```bash
git add .env  # NEVER DO THIS
```

### **❌ DON'T: Hardcode secrets**
```typescript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXX",  // NO!
};
```

### **❌ DON'T: Log secrets**
```typescript
console.log('API Key:', process.env.API_KEY);  // NO!
```

### **❌ DON'T: Include secrets in error messages**
```typescript
throw new Error(`Auth failed with key ${apiKey}`);  // NO!
```

### **❌ DON'T: Commit database dumps**
```bash
git add backup.sql  # NEVER DO THIS
```

---

## ✅ What TO Do

### **✅ DO: Use environment variables**
```typescript
const apiKey = process.env.API_KEY;
if (!apiKey) {
  throw new Error('API_KEY is not set');
}
```

### **✅ DO: Use .env.example templates**
```bash
# .env.example (safe to commit)
NEXT_PUBLIC_API_URL=https://api.example.com
FIREBASE_PROJECT_ID=your-project-id
```

### **✅ DO: Mask secrets in logs**
```typescript
console.log('API Key:', apiKey ? '***' : 'not set');
```

### **✅ DO: Use 1Password for team secrets**
```bash
# Retrieve from 1Password
op item get "Vercel Token" --fields token
```

### **✅ DO: Rotate secrets regularly**
- Rotate API keys every 90 days
- Rotate service account keys annually
- Revoke unused tokens immediately

---

## 🔒 PII Protection

### **What is PII?**

Personally Identifiable Information includes:
- Names
- Email addresses
- Phone numbers
- Social Security Numbers
- Addresses
- IP addresses (in some jurisdictions)
- User IDs (in some contexts)
- Biometric data
- Medical records

### **PII Handling Rules**

1. **Never log PII**
   ```typescript
   // ❌ WRONG
   console.log('User:', user.email, user.ssn);
   
   // ✅ CORRECT
   console.log('User ID:', user.id);
   ```

2. **Never commit test data with real PII**
   ```typescript
   // ❌ WRONG
   const testUser = { email: 'john.doe@gmail.com' };
   
   // ✅ CORRECT
   const testUser = { email: 'test@example.com' };
   ```

3. **Encrypt PII at rest and in transit**
   - Use HTTPS (enforced by Vercel)
   - Encrypt database fields with sensitive data
   - Use Firebase Security Rules

4. **Minimize PII collection**
   - Only collect what's necessary
   - Delete when no longer needed
   - Provide data export/deletion

---

## 🛡️ Security Headers

**Configured in `vercel.json`:**

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "X-XSS-Protection",
          "value": "1; mode=block"
        },
        {
          "key": "Strict-Transport-Security",
          "value": "max-age=63072000; includeSubDomains; preload"
        },
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self' 'unsafe-inline'"
        }
      ]
    }
  ]
}
```

---

## 🔐 Authentication & Authorization

### **Firebase Auth**

```typescript
// ✅ Server-side auth check
import { verifyIdToken } from '@platform/auth-org';

const token = req.headers.authorization?.split('Bearer ')[1];
const decodedToken = await verifyIdToken(token);
```

### **Custom Claims**

```typescript
// ✅ Role-based access
if (!decodedToken.role === 'admin') {
  return res.status(403).json({ error: 'Forbidden' });
}
```

### **IAL2 (Veterans App)**

```typescript
// ✅ High assurance identity verification
// Uses login.gov or ID.me
// Requires government-issued ID verification
```

---

## 📋 Security Audit Checklist

### **Code Review**

- [ ] No secrets in source code
- [ ] Environment variables used properly
- [ ] Secrets not logged
- [ ] PII not exposed
- [ ] Input validation implemented
- [ ] SQL injection prevented (use ORMs)
- [ ] XSS prevented (React auto-escapes)
- [ ] CSRF protection enabled

### **Configuration**

- [ ] `.gitignore` includes all secret patterns
- [ ] Security headers configured
- [ ] CORS properly set
- [ ] HTTPS enforced
- [ ] CSP configured
- [ ] Rate limiting enabled

### **Dependencies**

- [ ] No known vulnerabilities (`pnpm audit`)
- [ ] Dependencies up to date
- [ ] No unused dependencies
- [ ] Lock file committed

---

## 🚨 Incident Response

### **If Secret is Committed**

1. **Immediately revoke the secret**
   - Regenerate API keys
   - Rotate tokens
   - Disable service accounts

2. **Remove from Git history**
   ```bash
   # Use BFG Repo Cleaner or git filter-branch
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch .env" \
     --prune-empty --tag-name-filter cat -- --all
   
   # Force push (if remote)
   git push origin --force --all
   ```

3. **Notify team**
   - Alert security team
   - Document incident
   - Update procedures

4. **Audit access logs**
   - Check if secret was used
   - Review access patterns
   - Look for unauthorized access

---

## 📚 Resources

### **Tools**

- [1Password](https://1password.com/) - Team secret management
- [GitLab Secret Detection](https://docs.gitlab.com/ee/user/application_security/secret_detection/)
- [git-secrets](https://github.com/awslabs/git-secrets)
- [Trufflehog](https://github.com/trufflesecurity/trufflehog)

### **Documentation**

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Firebase Security Rules](https://firebase.google.com/docs/rules)
- [Vercel Security](https://vercel.com/docs/security)
- [Next.js Security](https://nextjs.org/docs/advanced-features/security-headers)

---

## 📞 Contact

**Security Issues:** security@osakaoaks.org  
**General Questions:** team@osakaoaks.org

---

**Remember: Security is everyone's responsibility!** 🔒✨
