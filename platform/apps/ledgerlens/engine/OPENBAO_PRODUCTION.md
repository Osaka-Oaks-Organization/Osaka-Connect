# 🔐 OpenBao Production Setup - DATA LOSS PREVENTION

## ⚠️ CRITICAL: Dev Mode is NOT Persistent

**Current configuration (`-dev` mode) loses ALL encryption keys on restart.**

### What Dev Mode Means
```yaml
# docker-compose.yml (current)
engine-openbao:
  image: openbao/openbao:latest
  command: server -dev  # ⚠️ IN-MEMORY ONLY
```

**Consequences:**
- ✅ Auto-unseals (convenient for testing)
- ❌ **ALL DATA IN-MEMORY** (RAM only)
- ❌ **RESTART = PERMANENT DATA LOSS**
- ❌ Every `dek_wrapped` value becomes undecryptable
- ❌ All profile PII encrypted with those DEKs is **gone forever**

### Proof of Data Loss

```bash
# 1. Create encryption key
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao \
  bao write -f transit/keys/profile-dek type=aes256-gcm96

# 2. Encrypt sensitive data
CIPHER=$(docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao \
  bao write -field=ciphertext transit/encrypt/profile-dek \
  plaintext=$(echo -n "123-45-6789" | base64))

# 3. Store in database
psql -c "INSERT INTO profiles (person_id, ssn_wrapped) VALUES ('test', '$CIPHER')"

# 4. Restart container
docker compose restart engine-openbao

# 5. Try to decrypt
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao \
  bao write transit/decrypt/profile-dek ciphertext="$CIPHER"
# ❌ Error: Unsupported path - "transit" engine no longer exists!

# 6. Database still has the ciphertext
psql -c "SELECT ssn_wrapped FROM profiles WHERE person_id='test'"
# Result: vault:v1:GE/vMvYu... (UNRECOVERABLE)
```

**The ciphertext survives. The ability to read it does not.**

---

## 🔧 Production Configuration (Persistent Storage)

### Option 1: File-Based Storage (Simplest)

```yaml
# docker-compose.yml
engine-openbao:
  image: openbao/openbao:latest
  command: server
  volumes:
    - ./engine/openbao-config.hcl:/openbao/config/config.hcl:ro
    - openbao-data:/openbao/data
  environment:
    - BAO_ADDR=http://0.0.0.0:8200
  cap_add:
    - IPC_LOCK

volumes:
  openbao-data:
```

```hcl
# engine/openbao-config.hcl
storage "file" {
  path = "/openbao/data"
}

listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_disable = true  # Use TLS in real production!
}

api_addr = "http://openbao:8200"
ui = true
```

### Option 2: PostgreSQL Storage (Production-Grade)

```hcl
# engine/openbao-config.hcl
storage "postgresql" {
  connection_url = "postgres://openbao:CHANGEME@postgres:5432/openbao_storage?sslmode=disable"
  ha_enabled     = true
}

listener "tcp" {
  address     = "0.0.0.0:8200"
  tls_disable = false
  tls_cert_file = "/openbao/tls/cert.pem"
  tls_key_file  = "/openbao/tls/key.pem"
}

seal "transit" {
  # Optional: auto-unseal using AWS KMS or another OpenBao instance
  address            = "https://primary-bao.example.com:8200"
  token              = "s.XXXXXXXXXXXX"
  disable_renewal    = false
  key_name           = "autounseal"
  mount_path         = "transit/"
  tls_skip_verify    = false
}
```

---

## 🔑 Initial Setup (First Time Only)

### 1. Initialize OpenBao

```bash
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao bao operator init
```

**Output (SAVE THIS IMMEDIATELY):**
```
Unseal Key 1: jPE0Zk7xJXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
Unseal Key 2: mYT3Pl9wJXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
Unseal Key 3: oVR8Qm5tJXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
Unseal Key 4: nKL4Pm2aJXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
Unseal Key 5: pMW7Rn8bJXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX

Initial Root Token: hvs.XXXXXXXXXXXXXXXXXXXX

Vault initialized with 5 key shares and a key threshold of 3.
```

**⚠️ CRITICAL ACTIONS:**
1. **Copy all 5 unseal keys** to a secure password manager (1Password, BitWarden, etc.)
2. **Store root token** separately from unseal keys
3. **Distribute keys** - give 3 different people one key each, store other 2 offline
4. **Never store all keys together** - compromise of 3 keys = full access

### 2. Unseal After Every Restart

OpenBao starts **sealed** after any restart. You need 3 of 5 keys to unseal:

```bash
# Unseal with 3 keys (repeat 3 times with different keys)
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao \
  bao operator unseal jPE0Zk7xJXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX

docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao \
  bao operator unseal mYT3Pl9wJXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX

docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao \
  bao operator unseal oVR8Qm5tJXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX

# Check status
curl -s http://localhost:8200/v1/sys/health | jq '.sealed'
# false = unsealed and ready
```

### 3. Enable Transit Engine (One Time)

```bash
# Authenticate with root token
export BAO_TOKEN=hvs.XXXXXXXXXXXXXXXXXXXX

docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 \
  -e BAO_TOKEN=$BAO_TOKEN engine-openbao \
  bao secrets enable -path=transit transit

docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 \
  -e BAO_TOKEN=$BAO_TOKEN engine-openbao \
  bao write -f transit/keys/profile-master type=aes256-gcm96
```

### 4. Create Application Policy (Least Privilege)

```bash
# Create policy file
cat > /tmp/ledgerlens-policy.hcl <<'EOF'
# Allow wrapping and unwrapping DEKs
path "transit/encrypt/profile-*" {
  capabilities = ["update"]
}

path "transit/decrypt/profile-*" {
  capabilities = ["update"]
}

# Generate data keys for envelope encryption
path "transit/datakey/plaintext/profile-master" {
  capabilities = ["update"]
}

# NO access to key deletion or policy changes
EOF

# Upload policy
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 \
  -e BAO_TOKEN=$BAO_TOKEN engine-openbao \
  bao policy write ledgerlens-app /dev/stdin < /tmp/ledgerlens-policy.hcl

# Create app token with policy (store in .env)
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 \
  -e BAO_TOKEN=$BAO_TOKEN engine-openbao \
  bao token create -policy=ledgerlens-app -period=768h
```

**Update `.env`:**
```bash
OPENBAO_TOKEN=hvs.CAES...  # Use app token, NOT root token!
```

---

## 🧪 Test Persistence (Do This Now!)

```bash
# 1. Create profile with encrypted PII
curl -X POST http://localhost:8000/profiles \
  -H "Content-Type: application/json" \
  -d '{
    "person_id": "test-123",
    "ssn": "123-45-6789",
    "dob": "1990-01-01"
  }'

# 2. Verify encryption worked
docker compose exec engine-postgres psql -U app -d statements \
  -c "SELECT person_id, LEFT(ssn_wrapped, 30) FROM profiles WHERE person_id='test-123';"
# Should show: vault:v1:...

# 3. Restart OpenBao
docker compose restart engine-openbao

# 4. Unseal with 3 keys
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao bao operator unseal KEY1
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao bao operator unseal KEY2
docker compose exec -e BAO_ADDR=http://127.0.0.1:8200 engine-openbao bao operator unseal KEY3

# 5. Verify decryption still works
curl http://localhost:8000/profiles/test-123
# Should show: {"ssn": "123-45-6789", ...}
```

**If step 5 fails → data loss → fix config before adding real data!**

---

## 📋 Production Checklist

Before storing **any real PII**:

- [ ] Switched from `-dev` to persistent storage (file or PostgreSQL)
- [ ] Ran `bao operator init` and **saved unseal keys offline**
- [ ] Stored root token **separately** from unseal keys
- [ ] Distributed unseal keys to 3+ different secure locations
- [ ] Created application-specific token (not using root)
- [ ] Enabled TLS (`tls_disable = false`)
- [ ] Tested full restart + unseal + decrypt cycle
- [ ] Documented unseal procedure for on-call rotation
- [ ] Set up monitoring for sealed state alerts
- [ ] Configured automatic backups of storage backend

---

## 🚨 Disaster Recovery

### OpenBao is Sealed After Restart
```bash
# Normal - must unseal with 3 keys
bao operator unseal KEY1
bao operator unseal KEY2
bao operator unseal KEY3
```

### Lost Unseal Keys
**No recovery possible.** All encrypted data is permanently lost.
This is why key distribution and offline storage is critical.

### Lost Root Token
```bash
# Generate new root token using unseal keys
bao operator generate-root -init
bao operator generate-root -decode <otp> <encoded_token>
```

### Corrupted Storage Backend
**Restore from backup.**
- File storage: restore `/openbao/data` directory
- PostgreSQL: restore `openbao_storage` database

---

## 📊 Monitoring

Check seal status:
```bash
curl -s http://localhost:8200/v1/sys/health | jq '{sealed, initialized}'
```

**Alert if:**
- `"sealed": true` - Service cannot decrypt data
- `"initialized": false` - Storage backend lost

**Metrics to track:**
- Transit encrypt/decrypt latency
- Failed decrypt attempts (potential key loss)
- Seal status changes

---

## 🔗 References

- [OpenBao Production Hardening](https://openbao.org/docs/concepts/hardening)
- [Seal/Unseal Concepts](https://openbao.org/docs/concepts/seal)
- [Storage Backends](https://openbao.org/docs/configuration/storage)
- [Transit Secrets Engine](https://openbao.org/docs/secrets/transit)

---

**Current Status:** ⚠️ DEV MODE - Data loss on restart  
**Required Before Production:** Persistent storage + unseal keys backup
