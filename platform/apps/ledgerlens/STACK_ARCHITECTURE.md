# 🏗️ LedgerLens Full Stack Architecture

Complete guide to how requests flow through the hybrid statement-engine pipeline.

---

## 📦 Service Overview

| Service | Port | Role | Tech | Health Status |
|---------|------|------|------|---------------|
| **Statement Engine API** | 8000 | REST API, receives uploads, serves dashboard/disputes/forecast | FastAPI + Pydantic | ✅ Running |
| **PostgreSQL** | 5433→5432 | Durable storage: transactions (cents), profiles, encrypted PII, audit log, legal corpus | postgres:16-alpine | ✅ Healthy |
| **Valkey** | 6380→6379 | Celery message broker, ephemeral job queue | valkey:8-alpine | ✅ Running |
| **Celery Worker** | - | Async job processor: OCR cascade, reconciliation, categorization | Python + Celery | ✅ Running |
| **OpenBao** | 8200 | KMS: wraps/unwraps DEKs for envelope encryption | openbao/openbao | ⚠️ Dev mode |
| **Mailpit** | 8025 | SMTP capture: intercepts outbound emails (dispute letters) | axllent/mailpit | ✅ Healthy |
| **LedgerLens UI** | 3001 | Next.js frontend with demo login | Next.js 15 | ✅ Healthy |

---

## 🔌 Port Mapping (CRITICAL)

### Host Access (from your laptop)
```
localhost:3001  → LedgerLens UI
localhost:8000  → API (Swagger: /docs)
localhost:5433  → PostgreSQL
localhost:6380  → Valkey
localhost:8200  → OpenBao
localhost:8025  → Mailpit web UI
```

### Container Network (internal)
```
ledgerlens:3001      → Next.js
engine-api:8000      → FastAPI
engine-postgres:5432 → PostgreSQL (NOT 5433!)
engine-valkey:6379   → Valkey (NOT 6380!)
engine-openbao:8200  → OpenBao
engine-mailpit:8025  → Mailpit
```

### ⚠️ Common Mistake
```bash
# ❌ WRONG - will fail inside containers
DATABASE_URL=postgresql://app:app@localhost:5433/statements

# ✅ CORRECT - service name + internal port
DATABASE_URL=postgresql://app:app@engine-postgres:5432/statements
```

**Why:** The remapped ports (5433, 6380) only exist on your laptop's network interface. Inside the Docker network, containers communicate directly using service names and original ports.

---

## 🔄 Request Flow: Document Upload

### User uploads bank statement PDF

```
┌────────────────────────────────────────────────────────────────┐
│ 1. HTTP Request                                                │
└────────────────────────────────────────────────────────────────┘
   POST /documents
   Content-Type: multipart/form-data
   File: chase_2024_jan.pdf (6 pages, scanned)
        │
        ▼
┌────────────────────────────────────────────────────────────────┐
│ 2. FastAPI Endpoint (engine-api:8000)                          │
└────────────────────────────────────────────────────────────────┘
   • Validate file type, size
   • Generate unique doc_id
   • Store blob: /data/blobs/{doc_id}.pdf
   • Insert row:
     INSERT INTO documents (id, person_id, status, uploaded_at)
     VALUES (doc_id, person_id, 'uploaded', NOW())
   • Return 202 Accepted immediately
        │
        ▼
┌────────────────────────────────────────────────────────────────┐
│ 3. Enqueue Background Job                                      │
└────────────────────────────────────────────────────────────────┘
   celery_app.send_task('extract_statement', [doc_id])
        │
        ▼ (job serialized and pushed to Valkey queue)
┌────────────────────────────────────────────────────────────────┐
│ 4. Valkey (engine-valkey:6379)                                 │
└────────────────────────────────────────────────────────────────┘
   LPUSH celery:default '{"task":"extract_statement","args":[123]}'
   (ephemeral - nothing durable stored here)
        │
        ▼ (worker polling queue)
┌────────────────────────────────────────────────────────────────┐
│ 5. Celery Worker Picks Up Job                                  │
└────────────────────────────────────────────────────────────────┘
   @app.task
   def extract_statement(doc_id):
       # Update status
       UPDATE documents SET status='processing'
       
       # Start OCR cascade...
```

### OCR Cascade (Hybrid Escalation Ladder)

```
┌─────────────────────────────────────────────────────────────────┐
│ Rung 0: Native Text Layer (pdfplumber)                         │
└─────────────────────────────────────────────────────────────────┘
   • Extract embedded text (if present)
   • Cost: $0 per page
   • Speed: ~0.2s per page
   • Quality: Perfect for native PDFs
        │
        ▼
   ┌──────────────────┐
   │ Reconciliation   │  beginning_balance + Σ(transactions) == ending_balance?
   └──────────────────┘
        │
        ├─ ✅ YES → DONE (store tier=0, confidence=1.0)
        │
        └─ ❌ NO  → Escalate to Rung 1
                    │
                    ▼
┌─────────────────────────────────────────────────────────────────┐
│ Rung 1: Local OCR (ocrmypdf + tesseract)                       │
└─────────────────────────────────────────────────────────────────┘
   • OCR scanned/image PDFs locally
   • Cost: $0 per page
   • Speed: ~5s per page
   • Quality: Good for clean scans
        │
        ▼
   ┌──────────────────┐
   │ Reconciliation   │
   └──────────────────┘
        │
        ├─ ✅ YES → DONE (store tier=1, confidence=0.85)
        │
        └─ ❌ NO  → Escalate to Rung 2
                    │
                    ▼
┌─────────────────────────────────────────────────────────────────┐
│ Rung 2: Cloud Layout Model (PP-StructureV3)                    │
└─────────────────────────────────────────────────────────────────┘
   • Deep learning table structure + OCR
   • Cost: $0 (open source model)
   • Speed: ~15s per page (GPU helps)
   • Quality: Handles complex layouts
        │
        ▼
   ┌──────────────────┐
   │ Reconciliation   │
   └──────────────────┘
        │
        ├─ ✅ YES → DONE (store tier=2, confidence=0.95)
        │
        └─ ❌ NO  → Check consent for paid service
                    │
                    ├─ consent=true  → Escalate to Rung 4
                    └─ consent=false → Mark needs_review
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────┐
│ Rung 4: Adobe PDF Services (if consented)                      │
└─────────────────────────────────────────────────────────────────┘
   • Enterprise OCR with highest accuracy
   • Cost: $0.50 per 500 pages (free tier available)
   • Speed: ~3s per page (cloud)
   • Quality: 99%+ accuracy
        │
        ▼
   ┌──────────────────┐
   │ Reconciliation   │
   └──────────────────┘
        │
        ├─ ✅ YES → DONE (store tier=4, confidence=0.99)
        │
        └─ ❌ NO  → Mark needs_review (manual intervention)
```

### Transaction Storage

```
┌─────────────────────────────────────────────────────────────────┐
│ 6. Parse & Store Transactions                                  │
└─────────────────────────────────────────────────────────────────┘
   For each transaction extracted:
   
   INSERT INTO transactions (
     doc_id,
     person_id,
     date,
     description,
     amount_cents,    -- ⚠️ BigInteger cents, NEVER floats
     category,
     page_num,
     bbox,            -- [x1,y1,x2,y2] bounding box
     extraction_tier, -- 0=native, 1=tesseract, 2=paddle, 4=adobe
     created_at
   ) VALUES (...)
   
   • All money stored as INTEGER cents (no floating point)
   • Bounding box for audit trail (prove where data came from)
   • Extraction tier for quality tracking
        │
        ▼
┌─────────────────────────────────────────────────────────────────┐
│ 7. Categorization Ladder                                       │
└─────────────────────────────────────────────────────────────────┘
   • L0: Check manual override
   • L1: Lookup merchant_cache (O(1))
   • L2: Apply regex rules from category_rules table
   • L3: LLM classifier (Qwen2.5:7b via Ollama)
   • Write-back: Cache result for next time
        │
        ▼
┌─────────────────────────────────────────────────────────────────┐
│ 8. Update Document Status                                      │
└─────────────────────────────────────────────────────────────────┘
   UPDATE documents
   SET status = 'completed',
       extraction_tier = 1,
       page_count = 6,
       transaction_count = 47,
       completed_at = NOW()
   WHERE id = doc_id
```

---

## 🔐 Encryption Flow: Profile PII

When storing sensitive data (SSN, DOB, address):

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. Generate Data Encryption Key (DEK)                          │
└─────────────────────────────────────────────────────────────────┘
   HTTP POST openbao:8200/v1/transit/datakey/plaintext/profile-master
   
   Response:
   {
     "plaintext": "base64(random_256_bits)",  # DEK
     "ciphertext": "vault:v1:..."              # Wrapped DEK
   }
        │
        ▼
┌─────────────────────────────────────────────────────────────────┐
│ 2. Envelope Encryption (AES-256-GCM)                           │
└─────────────────────────────────────────────────────────────────┘
   For each field (ssn, dob, etc.):
   
   plaintext = "123-45-6789"
   aad = f"{person_id}:{field_name}"  # Additional Authenticated Data
   
   ciphertext, nonce, tag = AES_GCM_256.encrypt(
     key=DEK,
     plaintext=plaintext,
     aad=aad  # Binds ciphertext to specific profile+field
   )
        │
        ▼
┌─────────────────────────────────────────────────────────────────┐
│ 3. Generate Blind Index (for equality search)                  │
└─────────────────────────────────────────────────────────────────┘
   index_key = HKDF(master_index_key, person_id)
   blind_index = HMAC_SHA256(index_key, plaintext)
   
   • Allows WHERE ssn_index = blind_index
   • Cannot reverse to plaintext
   • Cannot correlate across profiles
        │
        ▼
┌─────────────────────────────────────────────────────────────────┐
│ 4. Store in Database                                           │
└─────────────────────────────────────────────────────────────────┘
   INSERT INTO profiles (
     person_id,
     dek_wrapped,        -- OpenBao-wrapped key
     ssn_encrypted,      -- ciphertext + nonce + tag
     ssn_index,          -- blind HMAC index
     encrypted_at
   ) VALUES (...)
   
   • Never store plaintext DEK
   • Never store plaintext PII
   • Wrapped DEK can only be unwrapped by OpenBao
```

### Decryption Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. Retrieve Profile                                            │
└─────────────────────────────────────────────────────────────────┘
   SELECT dek_wrapped, ssn_encrypted, person_id
   FROM profiles WHERE person_id = 'abc123'
        │
        ▼
┌─────────────────────────────────────────────────────────────────┐
│ 2. Unwrap DEK via OpenBao                                      │
└─────────────────────────────────────────────────────────────────┘
   HTTP POST openbao:8200/v1/transit/decrypt/profile-master
   Body: {"ciphertext": "vault:v1:..."}
   
   Response: {"plaintext": "base64(DEK)"}
   
   ⚠️ DEK never stored in app memory - only used transiently
        │
        ▼
┌─────────────────────────────────────────────────────────────────┐
│ 3. Decrypt Field                                               │
└─────────────────────────────────────────────────────────────────┘
   aad = f"{person_id}:ssn"
   plaintext = AES_GCM_256.decrypt(
     key=DEK,
     ciphertext=ssn_encrypted,
     aad=aad  # Verifies not tampered or moved
   )
   
   • AAD mismatch → decryption fails
   • Prevents copying ciphertext to different profile
        │
        ▼
┌─────────────────────────────────────────────────────────────────┐
│ 4. Audit Log                                                   │
└─────────────────────────────────────────────────────────────────┘
   INSERT INTO audit_log (
     actor_id,
     action,
     resource_type,
     resource_id,
     purpose,         -- GLBA required
     ip_address,
     timestamp
   ) VALUES (
     'user-456',
     'decrypt_pii',
     'profile',
     'abc123',
     'FCRA dispute review',
     '10.0.1.5',
     NOW()
   )
```

---

## 📊 Dashboard Query Flow

User requests dashboard data:

```
GET /dashboard?person_id=abc123
     │
     ▼
┌─────────────────────────────────────────────────────────────────┐
│ 1. API Endpoint                                                │
└─────────────────────────────────────────────────────────────────┘
   • Authenticate request (JWT/session)
   • Verify GLBA purpose
   • Check consent flags
        │
        ▼
┌─────────────────────────────────────────────────────────────────┐
│ 2. Matrix Query (matrix.py)                                    │
└─────────────────────────────────────────────────────────────────┘
   SELECT
     date,
     SUM(CASE WHEN amount_cents > 0 THEN amount_cents ELSE 0 END) AS inflow_cents,
     SUM(CASE WHEN amount_cents < 0 THEN ABS(amount_cents) ELSE 0 END) AS outflow_cents,
     SUM(amount_cents) AS net_cents
   FROM transactions
   WHERE person_id = 'abc123'
     AND status = 'completed'
   GROUP BY date
   ORDER BY date
        │
        ▼
┌─────────────────────────────────────────────────────────────────┐
│ 3. Categorization Breakdown                                    │
└─────────────────────────────────────────────────────────────────┘
   SELECT category, SUM(ABS(amount_cents)) AS total_cents
   FROM transactions
   WHERE person_id = 'abc123'
     AND amount_cents < 0  -- Only expenses
   GROUP BY category
   ORDER BY total_cents DESC
        │
        ▼
┌─────────────────────────────────────────────────────────────────┐
│ 4. Forecast (forecast.py)                                      │
└─────────────────────────────────────────────────────────────────┐
   • Detect recurring streams (rent, salary, subscriptions)
   • Project 30/60/90 day cash flow
   • Calculate runway: current_balance / avg_monthly_burn
   • ⚠️ NEVER fabricate credit scores (FCRA violation)
        │
        ▼
   Return JSON response
```

---

## 🧪 Verification Commands

### Check All Services
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/ledgerlens

# Overview
docker compose --profile engine ps

# API (should show Swagger HTML)
curl -s localhost:8000/docs | head -20

# PostgreSQL
docker compose exec engine-postgres pg_isready -U app -d statements

# Valkey
docker compose exec engine-valkey valkey-cli ping

# OpenBao (expect sealed:false in dev mode)
curl -s localhost:8200/v1/sys/health | jq '{sealed, initialized}'

# Mailpit
open http://localhost:8025

# LedgerLens UI
open http://localhost:3001/login
```

### Watch Worker Process Jobs
```bash
# See real-time job execution
docker compose logs -f engine-worker

# Trigger test job
curl -X POST http://localhost:8000/test/enqueue
```

### Test Full Upload Pipeline
```bash
# Upload statement
curl -X POST http://localhost:8000/documents \
  -F "file=@/path/to/statement.pdf" \
  -H "Authorization: Bearer demo-token"

# Watch worker process it
docker compose logs -f engine-worker | grep extract

# Check results
psql postgresql://app:app@localhost:5433/statements \
  -c "SELECT status, extraction_tier, transaction_count FROM documents ORDER BY uploaded_at DESC LIMIT 1;"
```

---

## 🎯 Key Architectural Decisions

### Why Celery + Valkey?
- **Async processing:** 6-page OCR takes 40s - can't block HTTP request
- **Retry logic:** Transient failures (network, API rate limits) auto-retry
- **Scaling:** Add more workers horizontally without API changes

### Why Envelope Encryption?
- **Performance:** Decrypt only fields needed, not entire profile
- **Key rotation:** Rotate master key without re-encrypting all data
- **Compliance:** GLBA requires encryption at rest

### Why Blind Indexes?
- **Searchability:** Find profile by SSN without full table scan
- **Privacy:** Cannot reverse index to plaintext
- **Isolation:** HMAC per-profile prevents correlation attacks

### Why Money as Integer Cents?
- **No rounding errors:** 0.1 + 0.2 ≠ 0.3 in floating point
- **Reconciliation accuracy:** Must match to exact cent
- **Database native:** Postgres handles BigInt efficiently

### Why Reconciliation Gates?
- **Cost control:** Only escalate when necessary
- **Quality proof:** If balance closes, extraction is defensible
- **Audit trail:** Know exactly which tier produced which data

---

## 🔗 Service Dependencies

```
                    ┌─────────────────┐
                    │  LedgerLens UI  │
                    │   (Next.js)     │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  Statement API  │
                    │   (FastAPI)     │
                    └─┬──┬──┬──┬──┬──┘
                      │  │  │  │  │
         ┌────────────┘  │  │  │  └──────────────┐
         │                │  │  │                 │
    ┌────▼─────┐   ┌─────▼──▼──▼─────┐    ┌─────▼──────┐
    │ OpenBao  │   │   PostgreSQL    │    │  Mailpit   │
    │   KMS    │   │   (durable)     │    │   SMTP     │
    └──────────┘   └─────────────────┘    └────────────┘
                             │
                    ┌────────▼────────┐
                    │     Valkey      │
                    │  (job queue)    │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  Celery Worker  │
                    │  (async jobs)   │
                    └─────────────────┘
```

**Critical paths:**
- Worker → Postgres: Store extraction results
- Worker → OpenBao: Wrap/unwrap DEKs
- API → OpenBao: Decrypt PII on read
- API → Mailpit: Send dispute letters (captured locally)

---

## 📚 API Endpoints

Visit http://localhost:8000/docs for interactive Swagger documentation.

**Key routes:**
- `POST /documents` - Upload statement
- `GET /documents/{id}` - Check extraction status
- `GET /dashboard` - Transaction matrix
- `GET /forecast` - Cash flow projection
- `POST /disputes` - Generate FCRA dispute letter
- `GET /legal/cfr/{title}/{section}` - Fetch regulation text

---

**Status:** ✅ All 7 containers healthy and communicating  
**Next:** Test full upload pipeline or configure production OpenBao storage
