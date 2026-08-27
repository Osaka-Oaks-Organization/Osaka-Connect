# LedgerLens + Statement-Engine Quick Start

## 🚀 Start Services

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/ledgerlens

# Full stack (Next.js + backend)
docker compose --profile engine up -d

# View logs
docker compose --profile engine logs -f
```

## 🌐 Access URLs

| Service | URL | Credentials |
|---------|-----|-------------|
| **LedgerLens UI** | http://localhost:3001 | - |
| **API Docs** | http://localhost:8000/docs | - |
| **OpenBao UI** | http://localhost:8200 | Token: `dev-root-token` |
| **Mailpit UI** | http://localhost:8025 | - |
| **PostgreSQL** | localhost:5433 | User: `app` / Pass: `app` |
| **Valkey** | localhost:6380 | - |

## 🛠️ Common Commands

### Service Management
```bash
# Start all services
docker compose --profile engine up -d

# Stop all services
docker compose --profile engine down

# Restart a service
docker compose --profile engine restart engine-api-1

# View service status
docker compose --profile engine ps

# View logs
docker compose --profile engine logs -f engine-api-1
```

### Database
```bash
# Run migrations
docker compose --profile engine exec engine-api-1 alembic upgrade head

# Connect to PostgreSQL
docker compose --profile engine exec engine-postgres-1 \
  psql -U app -d statements

# Check database version
docker compose --profile engine exec engine-postgres-1 \
  psql -U app -d statements -c "SELECT version();"
```

### OpenBao KMS
```bash
# Enable transit engine
docker compose --profile engine exec engine-openbao-1 \
  bao secrets enable transit

# Create encryption key
docker compose --profile engine exec engine-openbao-1 \
  bao write -f transit/keys/profile-dek type=aes256-gcm96

# List keys
docker compose --profile engine exec engine-openbao-1 \
  bao list transit/keys

# Check health
curl http://localhost:8200/v1/sys/health | jq
```

### Testing
```bash
# Upload a test statement
curl -X POST http://localhost:8000/documents/upload \
  -F "file=@statement.pdf" \
  -F "entity_id=1"

# Check API health
curl http://localhost:8000/health

# Test OpenBao encryption
curl -X POST http://localhost:8200/v1/transit/encrypt/profile-dek \
  -H "X-Vault-Token: dev-root-token" \
  -d '{"plaintext":"dGVzdA=="}'
```

## 📦 Git Commands

```bash
# Check status
git status

# Add new files
git add engine/ INTEGRATION.md DEPLOYMENT_SUCCESS.md

# Commit
git commit -m "feat: deploy statement-engine backend"

# Push to GitLab
git push veterans main

# Verify branch tracking
git branch -vv
```

## 🧹 Cleanup

```bash
# Stop and remove containers
docker compose --profile engine down

# Remove volumes (⚠️ deletes all data)
docker compose --profile engine down -v

# Clean build cache
docker builder prune -af

# Remove unused images
docker image prune -a
```

## 🔧 Troubleshooting

### Service won't start
```bash
# Check logs
docker compose --profile engine logs engine-api-1

# Restart service
docker compose --profile engine restart engine-api-1

# Rebuild without cache
docker compose --profile engine build --no-cache engine-api-1
```

### Database connection issues
```bash
# Check PostgreSQL is healthy
docker compose --profile engine ps engine-postgres-1

# Test connection
docker compose --profile engine exec engine-api-1 \
  python -c "from sqlalchemy import create_engine; \
  engine = create_engine('postgresql+psycopg://app:app@engine-postgres-1:5432/statements'); \
  print('Connection successful!' if engine.connect() else 'Failed')"
```

### Build failures
```bash
# Update lockfile
pnpm install

# Clear Docker cache
docker builder prune -af

# Rebuild from scratch
docker compose --profile engine build --no-cache
```

## 📚 Documentation

- **Integration Guide:** `INTEGRATION.md`
- **Deployment Status:** `DEPLOYMENT_SUCCESS.md`
- **Engine README:** `engine/README.md`
- **API Docs:** http://localhost:8000/docs

## 🎯 Next Steps

1. ✅ Services running
2. ⏭️ Run database migrations
3. ⏭️ Initialize OpenBao transit engine
4. ⏭️ Upload test statement
5. ⏭️ Verify OCR cascade
6. ⏭️ Test transaction categorization
7. ⏭️ Generate cash flow forecast
8. ⏭️ Commit to Git

---

**All systems operational! Ready for development and testing.**
