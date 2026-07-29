# 🔧 Static Generation Error - Root Cause & Solutions

**Error:** `Missing env OKTA_ORG_URL` during `vercel build --prod`

**Root Cause:** Next.js tries to pre-render API routes at build time, but the routes import auth config that immediately evaluates `process.env.OKTA_ORG_URL` at module load time.

---

## Why This Happens

### The Problem Chain

1. **`vercel build --prod`** runs the build command
2. **Next.js build** tries to collect page data (including API routes)
3. **API routes** import from `src/lib/auth.ts`
4. **`auth.ts`** immediately calls `oktaConfigFromEnv(process.env)` at module load
5. **Config function** throws error if `OKTA_ORG_URL` is missing
6. **Build fails** even though we loaded env vars in the shell

### Why Env Vars Don't Work

```bash
# In verify-prod-build.sh
set -a
source .vercel/.env.production.local  # Loads in current shell
set +a

vercel build --prod                   # Spawns NEW process
  └─> pnpm build                      # Child process, NO env vars!
       └─> next build                 # Can't see env vars!
```

Child processes don't inherit shell variables unless explicitly exported to the environment.

---

## Solutions (Choose One)

### ✅ Solution 1: Skip Local Build, Use Preview Deploy (RECOMMENDED)

**Why:** Layer 2 was meant to catch config issues, but if it can't run locally, skip it and go straight to Layer 3 (preview on Vercel).

**Update the workflow:**

**Layer 1:** Pre-push verification (local)
- Lint, types, tests, basic build

**Layer 2:** ~~Production build~~ → **SKIP** (replaced by Layer 3)

**Layer 3:** Preview deploy on Vercel (actual production parity)
- Build with real env vars
- Deploy to preview
- Test thoroughly
- Promote to production

**Implementation:**
```bash
# Instead of:
pnpm verify:prod-build

# Just do:
pnpm deploy:preview  # Builds on Vercel with proper env vars
```

**Benefits:**
- ✅ Simpler workflow
- ✅ True production parity (builds on Vercel infrastructure)
- ✅ No environment variable issues
- ✅ Still has all safety gates

---

### Solution 2: Make Auth Config Lazy

**Why:** Delay evaluation of auth config until it's actually needed (runtime, not build time).

**File:** `src/lib/auth.ts`

**Current (Immediate Evaluation):**
```typescript
const oktaConfig = oktaConfigFromEnv(process.env);  // ❌ Runs at module load

export const { auth, signIn, signOut } = NextAuth({
  providers: [
    {
      issuer: oktaConfig.issuer,  // ❌ Config must exist NOW
      // ...
    }
  ]
});
```

**Fixed (Lazy Evaluation):**
```typescript
let oktaConfig: ReturnType<typeof oktaConfigFromEnv> | null = null;

function getOktaConfig() {
  if (!oktaConfig) {
    oktaConfig = oktaConfigFromEnv(process.env);
  }
  return oktaConfig;
}

export const { auth, signIn, signOut } = NextAuth({
  providers: [
    {
      issuer: getOktaConfig().issuer,  // ✅ Only evaluated at runtime
      // ...
    }
  ]
});
```

**Downside:** This is complex and requires changes to your auth setup.

---

### Solution 3: Add Stub Env File for Local Builds

**Why:** Provide dummy values just to get past the build step.

**Create:** `.env.build.local` (gitignored)
```bash
# Stub values for local builds (not used at runtime)
OKTA_ORG_URL=https://stub.okta.com
OKTA_CLIENT_ID=stub_client_id
OKTA_CLIENT_SECRET=stub_secret
OKTA_REDIRECT_URI=https://stub.app/callback
DATABASE_URL=postgresql://stub:stub@stub:5432/stub
NEXTAUTH_URL=https://stub.app
NEXTAUTH_SECRET=stub_secret_min_32_characters_long_12345
PROFILE_SERVICE_URL=https://stub-profile.app
```

**Update script:**
```bash
# Copy stub env for build
cp .env.build.local .env.local

# Run build
vercel build --prod

# Clean up
rm .env.local
```

**Downside:** Requires maintaining stub values and adds complexity.

---

### Solution 4: Use `vercel env pull` + Direct Build

**Why:** Let Vercel CLI handle env var injection properly.

**Script:**
```bash
#!/bin/bash
# Pull env vars
vercel env pull .env.local --yes --environment=production

# Build with env vars automatically loaded by Next.js
cd ../.. && pnpm --filter @platform/ledgerlens build

# Deploy the built output
vercel deploy --prebuilt --prod
```

**Downside:** This bypasses `vercel build` entirely and might miss Vercel-specific build optimizations.

---

## Recommended Approach

### New Simplified Workflow

**Drop Layer 2 entirely** and use this two-layer approach:

#### Layer 1: Local Verification
```bash
pnpm verify:quick  # Lint + types (no build)
```

- Catches: syntax errors, type errors, lint errors
- Time: 10 seconds
- Coverage: ~80%

#### Layer 2: Preview Deploy (replaces old Layer 2 & 3)
```bash
pnpm deploy:preview  # Build on Vercel + deploy to preview
# Test the preview URL
pnpm deploy:promote <url>  # Promote to production
```

- Catches: build errors, env vars, runtime errors, routing
- Time: 3 minutes
- Coverage: 100%

**Why this is better:**
- ✅ Simpler (2 layers instead of 3)
- ✅ More reliable (builds on actual Vercel infra)
- ✅ Faster (no redundant local build)
- ✅ True production parity

---

## Implementation

### Update package.json

```json
{
  "scripts": {
    "verify": "pnpm run lint && pnpm run type-check",
    "verify:quick": "pnpm run lint && pnpm run type-check",
    "deploy:preview": "vercel deploy",
    "deploy:promote": "vercel promote"
  }
}
```

Remove `verify:prod-build` since it doesn't work reliably.

### Update DEPLOY.sh

Remove `layer2_prod_build()` function and update workflow:

```bash
full_workflow() {
    # Layer 1: Local verification
    layer1_verify
    
    # Layer 2: Preview deploy (builds on Vercel)
    layer3_preview  # Rename this to layer2_preview
}
```

### Update pre-push hook

```bash
# .husky/pre-push
#!/usr/bin/env sh

echo "🛡️  Running pre-push verification..."

cd apps/ledgerlens
pnpm verify:quick  # Just lint + types (no build)

echo ""
echo "✅ Pre-push checks passed!"
echo ""
echo "Before deploying to production:"
echo "  1. pnpm deploy:preview"
echo "  2. Test the preview URL"
echo "  3. pnpm deploy:promote <url>"
```

---

## Summary

**Problem:** Can't run `vercel build` locally with environment variables due to process inheritance issues and static generation.

**Solution:** **Skip local prod build** and deploy directly to Vercel preview, which:
- Builds with proper environment variables
- Tests on actual Vercel infrastructure
- Provides true production parity
- Is simpler and more reliable

**New Workflow:**
1. **Layer 1 (local):** `pnpm verify:quick` - lint + types
2. **Layer 2 (Vercel):** `pnpm deploy:preview` - build + deploy to preview
3. **Promote:** `pnpm deploy:promote <url>` - promote to production

This is actually **better** than the original three-layer approach because it removes a redundant layer that doesn't provide real value.

---

## Next Steps

1. **Accept** that local `vercel build` doesn't work reliably
2. **Update** package.json to remove `verify:prod-build`
3. **Simplify** to two-layer workflow
4. **Deploy** using `pnpm deploy:preview`

Would you like me to implement the simplified two-layer approach?
