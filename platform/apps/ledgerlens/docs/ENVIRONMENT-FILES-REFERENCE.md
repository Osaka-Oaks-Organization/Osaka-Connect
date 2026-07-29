# Environment Files Reference

Quick reference for where to put what configuration.

---

## 📁 File Locations & Purposes

### **Local Development (Your Machine)**

| File | Location | Purpose | When to Update |
|------|----------|---------|----------------|
| **`.env.local`** | Project root | App environment variables | Setup, password rotation |
| **`~/.pgpass`** | Home directory | PostgreSQL password file | Password rotation, new database |
| **`~/.zshrc`** | Home directory | Shell environment variables | Initial setup, new database |
| **`~/.neon/`** | Home directory | Neon CLI credentials | After `neon auth` |

---

## 🔧 `.env.local` (Application Environment)

**Location:** `/Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform/apps/ledgerlens/.env.local`

**Purpose:** Application runtime environment variables

**Contents:**
```bash
# Database
DATABASE_URL="postgresql://neondb_owner:PASSWORD@HOSTNAME-pooler.../neondb"
DATABASE_URL_UNPOOLED="postgresql://neondb_owner:PASSWORD@HOSTNAME.../neondb"

# Auth
AUTH_SECRET="..."
AUTH_URL="http://localhost:3001"

# Okta
AUTH_OKTA_ID="0oa..."
AUTH_OKTA_SECRET="..."
AUTH_OKTA_ISSUER="https://integrator-6797994.okta.com/oauth2/default"

# Optional
PROFILE_SERVICE_URL="http://127.0.0.1:8787"
PROFILE_SERVICE_TOKEN=""
```

**When to update:**
- ✅ Initial setup
- ✅ Password rotation
- ✅ Switching branches/databases
- ✅ Okta credential changes
- ✅ Regenerating AUTH_SECRET

**How to update:**
```bash
nano .env.local
# or
code .env.local
```

**How to get values:**
```bash
# Database URLs
neon cs vercel-dev --pooled    # DATABASE_URL
neon cs vercel-dev             # DATABASE_URL_UNPOOLED

# Auth secret
openssl rand -base64 32        # AUTH_SECRET

# Okta values from console
# https://integrator-6797994.okta.com/admin
```

**Security:**
- Permissions: `600` (read/write owner only)
- Never commit to Git (in `.gitignore`)
- Rotate password if exposed

---

## 🔐 `~/.pgpass` (PostgreSQL Password File)

**Location:** `/Users/m1876041/.pgpass`

**Purpose:** Passwordless `psql` connections

**Format:**
```
hostname:port:database:username:password
```

**Example:**
```
ep-lucky-pine-axoa2sjw.c-4.us-east-2.aws.neon.tech:5432:neondb:neondb_owner:npg_qrFT43PEtbIx
```

**When to update:**
- ✅ Initial setup
- ✅ Password rotation
- ✅ Adding new database connections

**How to update:**
```bash
nano ~/.pgpass
# Add new line for each connection
chmod 600 ~/.pgpass  # Required!
```

**Security:**
- **Must be `600` permissions** (PostgreSQL will ignore otherwise)
- One line per connection
- Supports wildcards: `*:5432:*:username:password`

**Test:**
```bash
# Should connect without password prompt
psql -h ep-lucky-pine-axoa2sjw.c-4.us-east-2.aws.neon.tech -U neondb_owner -d neondb
```

---

## 🐚 `~/.zshrc` (Shell Environment)

**Location:** `/Users/m1876041/.zshrc`

**Purpose:** Default PostgreSQL connection variables for shell

**Contents:**
```bash
# Neon PostgreSQL connection (osaka-oaks-platform)
export PGHOST="ep-lucky-pine-axoa2sjw.c-4.us-east-2.aws.neon.tech"
export PGPORT="5432"
export PGDATABASE="neondb"
export PGUSER="neondb_owner"
export PGSSLMODE="require"
```

**When to update:**
- ✅ Initial setup
- ✅ Changing default database
- ✅ Hostname changes (rare with Neon)

**Why no PGPASSWORD?**
- Password stored in `~/.pgpass` instead (more secure)
- Prevents password in shell history
- Prevents accidental display with `env`

**How to update:**
```bash
nano ~/.zshrc
# or
echo 'export PGHOST="new-host"' >> ~/.zshrc

# Reload shell
source ~/.zshrc
```

**Test:**
```bash
env | grep ^PG
# Should show: PGHOST, PGPORT, PGDATABASE, PGUSER, PGSSLMODE

psql  # Should connect without any arguments
```

---

## 🔑 `~/.neon/` (Neon CLI Credentials)

**Location:** `/Users/m1876041/.neon/`

**Purpose:** Neon CLI authentication and context

**Files:**
- `credentials.json` - OAuth tokens from `neon auth`
- Context file - Default organization/project

**When to update:**
- ✅ Initial setup: `neon auth`
- ✅ Token expired: `neon auth` again
- ✅ Switch org: `neon link --org-id <id>`

**Security:**
- Auto-managed by Neon CLI
- Don't edit manually
- Token refreshes automatically

---

## ☁️ Vercel Environment Variables

**Location:** Vercel Dashboard → Project → Settings → Environment Variables

**Purpose:** Production, Preview, and Development deployments

**NOT manually edited!** Set automatically by Vercel-Neon integration.

**Variables injected:**
```
DATABASE_URL
DATABASE_URL_UNPOOLED
POSTGRES_URL
POSTGRES_PRISMA_URL
POSTGRES_URL_NON_POOLING
PGHOST
PGPORT
PGDATABASE
PGUSER
PGPASSWORD
```

Plus your custom variables:
```
AUTH_SECRET
AUTH_OKTA_ID
AUTH_OKTA_SECRET
AUTH_OKTA_ISSUER
```

**When to update manually:**
- Auth secrets (AUTH_SECRET, AUTH_OKTA_*)
- Custom app variables
- Feature flags

**How to update:**
1. Vercel Dashboard → Settings → Environment Variables
2. Click **Add New**
3. Set key, value, and environment (Production/Preview/Development)
4. Click **Save**
5. Redeploy to apply

**Database variables auto-updated when:**
- Password rotated in Neon
- Integration resync triggered
- New preview branch created

---

## 🎯 Quick Comparison

| Variable | `.env.local` | `~/.pgpass` | `~/.zshrc` | Vercel |
|----------|:------------:|:-----------:|:----------:|:------:|
| DATABASE_URL | ✅ | - | - | ✅ (auto) |
| PGHOST | - | ✅ | ✅ | ✅ (auto) |
| PGPASSWORD | ✅ (in URL) | ✅ | ❌ | ✅ (auto) |
| AUTH_SECRET | ✅ | - | - | ✅ (manual) |
| AUTH_OKTA_* | ✅ | - | - | ✅ (manual) |

---

## 🔄 Update Workflows

### **When Password is Rotated:**

1. **Reset in Neon Console**
   - https://console.neon.tech → Connection Details → Reset

2. **Get new connection strings**
   ```bash
   neon cs vercel-dev --pooled
   neon cs vercel-dev
   ```

3. **Update local files**
   ```bash
   # Update .env.local
   nano .env.local
   # Replace DATABASE_URL and DATABASE_URL_UNPOOLED
   
   # Update .pgpass
   nano ~/.pgpass
   # Replace password in connection string
   
   # .zshrc doesn't need update (no PGPASSWORD)
   ```

4. **Vercel auto-updates** (if integration installed)
   - Or manually update in Vercel Dashboard → Environment Variables

5. **Restart dev server**
   ```bash
   pkill -f "astro dev"
   pnpm dev --port 3001
   ```

### **When Adding New Environment Variable:**

1. **Add to `.env.local` first**
   ```bash
   echo 'NEW_VAR="value"' >> .env.local
   ```

2. **Test locally**
   ```bash
   pnpm dev --port 3001
   ```

3. **Add to Vercel**
   - Dashboard → Environment Variables → Add New
   - Set for Production/Preview/Development as needed

4. **Redeploy on Vercel**

### **When Switching Branches/Databases:**

1. **Get new connection strings**
   ```bash
   # List branches
   neon branches list
   
   # Get connection strings for different branch
   neon cs production --pooled
   neon cs production
   ```

2. **Update `.env.local`**
   ```bash
   nano .env.local
   # Replace DATABASE_URL values
   ```

3. **Update `.pgpass` if needed**
   ```bash
   nano ~/.pgpass
   # Add new line or update existing
   ```

4. **Restart app**

---

## 🆘 Troubleshooting

### **"psql: connection refused"**

Check in order:
1. `.pgpass` permissions: `ls -la ~/.pgpass` (must be `600`)
2. Environment variables: `env | grep ^PG`
3. Network/firewall: `telnet $PGHOST 5432`
4. Password correct: Try manual connection with password

### **"App can't connect to database"**

1. Check `.env.local` exists: `ls -la .env.local`
2. Check values loaded: `cat .env.local | grep DATABASE_URL`
3. Check app reads it: Add `console.log(process.env.DATABASE_URL)` temporarily
4. Restart dev server

### **"Vercel deployment fails with DB error"**

1. Check Vercel → Environment Variables are set
2. Check integration: Neon Console → Integrations → Status
3. Force resync: Neon → Integrations → Manage → Save changes
4. Redeploy on Vercel

### **"neon: command not found"**

1. Check installation: `which neon`
2. If missing: `brew install neonctl`
3. Check PATH: `echo $PATH | grep neon`
4. Reload shell: `source ~/.zshrc`

---

## ✅ Security Checklist

- [ ] `.env.local` has `600` permissions
- [ ] `.env.local` is in `.gitignore`
- [ ] `~/.pgpass` has `600` permissions
- [ ] No `PGPASSWORD` in `~/.zshrc`
- [ ] Passwords rotated if exposed in chat/logs
- [ ] Separate credentials for prod/dev/preview
- [ ] AUTH_SECRET is different in prod vs local
- [ ] No secrets committed to Git

---

## 📚 Related Docs

- **`ENV-TEMPLATE.md`** - Full environment template
- **`NEON-CLI-SETUP.md`** - Neon CLI usage
- **`VERCEL-NEON-INTEGRATION.md`** - Vercel integration setup
- **`LOCAL-SETUP.md`** - Local development guide
