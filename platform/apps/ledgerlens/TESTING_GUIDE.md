# 🧪 LedgerLens Testing Guide

Complete guide to test all features using demo login.

---

## 🚀 Quick Start

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/ledgerlens

# Start full stack
docker compose --profile engine up -d

# Wait for healthy status
docker compose ps

# Access application
open http://localhost:3001/login
```

---

## 🔑 Demo Credentials

| User | Email | Password | Access |
|------|-------|----------|--------|
| **Regular** | `demo@ledgerlens.local` | `demo123` | User features only |
| **Admin** | `admin@ledgerlens.local` | `admin123` | Full admin access |

---

## ✅ Test Checklist

### 1. Authentication Flow

**Test demo login:**
```
□ Navigate to http://localhost:3001/login
□ See "Demo Mode Active" badge
□ See demo credentials listed
□ Enter demo@ledgerlens.local / demo123
□ Click "Sign in with Demo Account"
□ Redirect to /workspace
□ See user name "Demo User" in header
```

**Test session persistence:**
```
□ Refresh page - still logged in
□ Close tab, reopen - session restored
□ Navigate between pages - no re-login
```

**Test logout:**
```
□ Click profile menu → Sign out
□ Redirect to /login
□ Confirm logged out
```

**Test admin access:**
```
□ Login as demo@ledgerlens.local
□ Navigate to /admin
□ Should redirect to /unauthorized
□ Logout
□ Login as admin@ledgerlens.local
□ Navigate to /admin
□ Should show admin dashboard
```

---

### 2. Frontend Routing

Test all protected routes work:

**User Routes:**
```bash
□ /workspace - Main dashboard
□ /workspace/ledger - Ledger entries table
□ /workspace/documents - Upload interface
□ /workspace/budget - Budget planner
□ /workspace/forecast - Cash flow forecast
□ /workspace/letters - Dispute letters
```

**Admin Routes (as admin):**
```bash
□ /admin - Admin dashboard
□ /admin/users - User management
□ /admin/settings - System config
□ /admin/logs - Activity logs
```

**Public Routes:**
```bash
□ / - Homepage (accessible when logged out)
□ /login - Login page
□ /auth/error - Auth error page
□ /unauthorized - Access denied page
```

---

### 3. Backend API

**Test API availability:**
```bash
# Swagger docs
curl -s http://localhost:8000/docs | grep -q "Swagger UI" && echo "✅ API docs working"

# Health check
curl -s http://localhost:8000/health | jq '.'

# Expected: {"status": "healthy", "database": "connected", ...}
```

**Test document upload:**
```bash
# Create test PDF
echo "Test bank statement" > /tmp/test.txt
curl -X POST http://localhost:8000/documents \
  -F "file=@/tmp/test.txt" \
  -H "Content-Type: multipart/form-data"

# Expected: {"doc_id": "...", "status": "uploaded"}
```

**Test dashboard endpoint:**
```bash
curl -s http://localhost:8000/dashboard?person_id=demo-user-1 | jq '.'

# Expected: Transaction matrix data
```

---

### 4. Database Connectivity

**From laptop (remapped ports):**
```bash
# PostgreSQL
psql postgresql://app:app@localhost:5433/statements -c "SELECT version();"

# Should connect successfully
```

**From inside containers (internal ports):**
```bash
# Verify API uses correct connection string
docker compose exec engine-api env | grep DATABASE_URL

# Expected: postgresql+psycopg://app:app@engine-postgres:5432/statements
# NOT localhost:5433!
```

**Test Valkey:**
```bash
docker compose exec engine-valkey valkey-cli ping

# Expected: PONG
```

---

### 5. Celery Worker Jobs

**Watch worker logs:**
```bash
docker compose logs -f engine-worker
```

**Trigger test job:**
```bash
curl -X POST http://localhost:8000/test/enqueue-job
```

**Verify execution:**
```bash
# Check worker logs for job pickup and completion
# Should see: "Task extract_statement[...] succeeded"
```

---

### 6. OpenBao KMS

**Check health:**
```bash
curl -s http://localhost:8200/v1/sys/health | jq '{sealed, initialized, version}'

# Expected:
# {
#   "sealed": false,
#   "initialized": true,
#   "version": "2.6.2"
# }
```

**Test transit encryption:**
```bash
# Enable transit engine
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao \
  bao secrets enable -path=transit transit

# Create key
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao \
  bao write -f transit/keys/test type=aes256-gcm96

# Encrypt
CIPHER=$(docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao \
  bao write -field=ciphertext transit/encrypt/test \
  plaintext=$(echo -n "sensitive-data" | base64))

echo "Ciphertext: $CIPHER"

# Decrypt
PLAIN=$(docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao \
  bao write -field=plaintext transit/decrypt/test \
  ciphertext="$CIPHER" | base64 -d)

echo "Decrypted: $PLAIN"
# Expected: sensitive-data
```

**⚠️ Test data loss (dev mode):**
```bash
# Restart OpenBao
docker compose restart engine-openbao
sleep 3

# Try to decrypt same ciphertext
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao \
  bao write transit/decrypt/test ciphertext="$CIPHER" 2>&1

# Expected: ERROR - transit engine no longer exists
# This proves dev mode is NOT persistent!
```

---

### 7. Mailpit SMTP Capture

**Access web UI:**
```bash
open http://localhost:8025
```

**Test email capture:**
```bash
# Trigger dispute letter generation (when implemented)
curl -X POST http://localhost:8000/disputes \
  -H "Content-Type: application/json" \
  -d '{"person_id": "demo-user-1", "bureau": "experian", "account_id": "test"}'

# Check Mailpit inbox at http://localhost:8025
# Should see captured email (never sent to real address)
```

---

### 8. OCR Pipeline (when PDF uploaded)

**Test extraction tiers:**

```bash
# 1. Upload native PDF (text layer exists)
curl -X POST http://localhost:8000/documents \
  -F "file=@path/to/native_statement.pdf"

# Expected tier: 0 (pdfplumber)

# 2. Upload scanned PDF (image-based)
curl -X POST http://localhost:8000/documents \
  -F "file=@path/to/scanned_statement.pdf"

# Expected tier: 1 or 2 (tesseract or PaddleOCR)

# 3. Check extraction results
docker compose logs engine-worker | tail -50

# Should see:
# - "Starting extraction for doc_id=..."
# - "Tier 0 failed, escalating to tier 1"
# - "Reconciliation passed at tier 1"
# - "Stored 47 transactions"
```

**Verify stored data:**
```bash
docker compose exec engine-postgres psql -U app -d statements -c "
  SELECT
    id,
    status,
    extraction_tier,
    page_count,
    transaction_count
  FROM documents
  ORDER BY uploaded_at DESC
  LIMIT 5;
"
```

---

### 9. Transaction Categorization

**Test categorization ladder:**

```bash
# Query transactions with categories
docker compose exec engine-postgres psql -U app -d statements -c "
  SELECT
    description,
    category,
    amount_cents,
    categorization_method
  FROM transactions
  WHERE person_id = 'demo-user-1'
  ORDER BY date DESC
  LIMIT 10;
"

# Categorization methods:
# - manual: User override
# - cache: Merchant cache hit
# - regex: Rule match
# - llm: LLM classifier
```

---

### 10. Encryption & Audit Trail

**Test PII encryption:**

```bash
# Create profile with encrypted fields
curl -X POST http://localhost:8000/profiles \
  -H "Content-Type: application/json" \
  -d '{
    "person_id": "test-encrypt",
    "ssn": "123-45-6789",
    "dob": "1990-01-01"
  }'

# Verify stored as ciphertext
docker compose exec engine-postgres psql -U app -d statements -c "
  SELECT
    person_id,
    LEFT(dek_wrapped, 30) AS wrapped_key,
    LEFT(ssn_encrypted, 50) AS encrypted_ssn
  FROM profiles
  WHERE person_id = 'test-encrypt';
"

# Should show: vault:v1:... (not plaintext)
```

**Check audit log:**
```bash
docker compose exec engine-postgres psql -U app -d statements -c "
  SELECT
    actor_id,
    action,
    resource_type,
    resource_id,
    purpose,
    timestamp
  FROM audit_log
  ORDER BY timestamp DESC
  LIMIT 10;
"

# Should log every PII access with GLBA purpose
```

---

## 🐛 Troubleshooting

### Demo login form not showing
```bash
# Check environment variable
docker compose exec ledgerlens env | grep DEMO

# Should see:
# ENABLE_DEMO_LOGIN=true
# NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true

# If missing, rebuild:
docker compose up --build -d
```

### "Invalid email or password"
```bash
# Check credentials exactly match
Email: demo@ledgerlens.local (not .com!)
Password: demo123 (lowercase, no spaces)

# Check backend variable
docker compose exec ledgerlens env | grep ENABLE_DEMO_LOGIN
# Must be: ENABLE_DEMO_LOGIN=true
```

### Database connection refused
```bash
# Check containers are running
docker compose --profile engine ps

# Should all show "Up" or "healthy"

# Check internal networking
docker compose exec engine-api ping -c 2 engine-postgres
# Should succeed

# Verify connection string uses service name
docker compose exec engine-api env | grep DATABASE_URL
# Should be: ...@engine-postgres:5432/... (NOT localhost:5433)
```

### Worker not processing jobs
```bash
# Check worker is running
docker compose logs engine-worker | tail -20

# Should see: "celery@... ready"

# Check Valkey connection
docker compose exec engine-worker env | grep REDIS_URL
# Should be: redis://engine-valkey:6379/0

# Test Valkey
docker compose exec engine-valkey valkey-cli ping
# Should return: PONG
```

### OpenBao sealed
```bash
# Check seal status
curl -s http://localhost:8200/v1/sys/health | jq '.sealed'

# If true (sealed):
docker compose logs engine-openbao | tail -20

# Dev mode should auto-unseal
# If using production config, need to manually unseal with 3 keys
```

---

## 📊 Performance Benchmarks

**Expected timings:**

| Operation | Time | Notes |
|-----------|------|-------|
| Demo login | <500ms | No database lookup |
| Native PDF extract (10 pages) | 2-5s | pdfplumber |
| OCR scan (10 pages) | 30-50s | tesseract |
| PaddleOCR (10 pages) | 60-120s | GPU helps |
| Transaction categorization | <100ms | Cached merchants |
| LLM categorization | 1-3s | Per transaction |
| Dashboard query | <200ms | 1000 transactions |
| Encrypt PII field | 50-100ms | OpenBao round-trip |

---

## 🔐 Security Testing

**Test AAD binding:**
```bash
# Encrypt field for profile A
# Copy ciphertext to profile B
# Try to decrypt
# Expected: FAIL (AAD mismatch prevents reuse)
```

**Test blind index isolation:**
```bash
# Same SSN in two profiles should have different indexes
# Prevents correlation attacks across tenants
```

**Test GLBA audit:**
```bash
# Every PII decrypt must log:
# - Who accessed (actor_id)
# - What resource (resource_id)  
# - Why (purpose - must be legitimate)
# - When (timestamp)
# - Where from (ip_address)
```

---

## 📚 Documentation References

- **Demo Login:** `DEMO_LOGIN.md` - Setup guide
- **Credentials:** `DEMO_CREDENTIALS.md` - Quick reference
- **Architecture:** `STACK_ARCHITECTURE.md` - Request flows
- **OpenBao:** `OPENBAO_PRODUCTION.md` - Production setup
- **Integration:** `INTEGRATION.md` - Module details
- **Quick Start:** `QUICK_START.md` - Commands

---

## ✅ Pre-Production Checklist

Before deploying with real data:

- [ ] Switch OpenBao from dev mode to persistent storage
- [ ] Initialize OpenBao and save unseal keys offline
- [ ] Test full restart + unseal + decrypt cycle
- [ ] Disable demo login (`ENABLE_DEMO_LOGIN=false`)
- [ ] Configure real Okta OIDC credentials
- [ ] Enable TLS for all services
- [ ] Set up database backups
- [ ] Configure monitoring/alerts
- [ ] Review audit log retention policy
- [ ] Document incident response procedures
- [ ] Perform penetration testing
- [ ] GLBA compliance review

---

**Current Status:** ✅ Demo environment fully functional  
**Safe for:** Testing, development, feature demos  
**Not safe for:** Real PII, production data, regulatory compliance

**Test away!** 🚀
