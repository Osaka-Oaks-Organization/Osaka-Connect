# 🐳 Podman Setup for LedgerLens

Complete guide for running LedgerLens with Podman (Docker-compatible alternative).

---

## Why Podman?

- **Daemonless** - No background service required
- **Rootless** - Run containers without root privileges
- **Docker-compatible** - Drop-in replacement for Docker
- **Systemd integration** - Native systemd support
- **Security** - Better default security posture

---

## Installation

### macOS
```bash
brew install podman
podman machine init
podman machine start
```

### Linux (Fedora/RHEL/CentOS)
```bash
sudo dnf install podman podman-compose
```

### Linux (Ubuntu/Debian)
```bash
sudo apt-get update
sudo apt-get install podman podman-compose
```

---

## Build & Run

### 1. Environment Setup

Create `.env` file:

```bash
# Database
POSTGRES_PASSWORD=your_secure_password

# Auth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=$(openssl rand -base64 32)

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Plaid
PLAID_CLIENT_ID=your_plaid_client_id
PLAID_SECRET=your_plaid_secret
PLAID_ENV=sandbox

# Encryption (for Plaid tokens)
ENCRYPTION_KEY=$(openssl rand -hex 32)

# LLM (optional, for parser fallback)
OPENAI_API_KEY=your_openai_api_key
```

### 2. Build Image

```bash
# Using Containerfile (Podman native)
podman build -t ledgerlens -f Containerfile .

# Or using docker-compose.yml
podman-compose build
```

### 3. Run with Podman Compose

```bash
# Start all services
podman-compose up -d

# View logs
podman-compose logs -f

# Stop services
podman-compose down
```

### 4. Run Manually (without compose)

```bash
# Create network
podman network create ledgerlens-net

# Run Postgres
podman run -d \
  --name ledgerlens-db \
  --network ledgerlens-net \
  -e POSTGRES_DB=ledgerlens \
  -e POSTGRES_USER=ledgerlens \
  -e POSTGRES_PASSWORD=changeme \
  -v ledgerlens-postgres:/var/lib/postgresql/data \
  -p 5432:5432 \
  postgres:16-alpine

# Run App
podman run -d \
  --name ledgerlens-app \
  --network ledgerlens-net \
  -e DATABASE_URL=postgresql://ledgerlens:changeme@ledgerlens-db:5432/ledgerlens \
  -e NEXTAUTH_URL=http://localhost:3000 \
  -e NEXTAUTH_SECRET=your_secret \
  -v ledgerlens-uploads:/app/uploads \
  -p 3000:3000 \
  ledgerlens
```

---

## Database Migrations

### Run migrations on first start:

```bash
# Enter the database container
podman exec -it ledgerlens-db psql -U ledgerlens -d ledgerlens

# Or run migrations from host
podman exec -i ledgerlens-db psql -U ledgerlens -d ledgerlens < migrations/001_initial_schema.sql
podman exec -i ledgerlens-db psql -U ledgerlens -d ledgerlens < migrations/002_add_plaid_tables.sql
podman exec -i ledgerlens-db psql -U ledgerlens -d ledgerlens < migrations/003_add_document_metadata.sql
podman exec -i ledgerlens-db psql -U ledgerlens -d ledgerlens < migrations/004_add_credit_tables.sql
```

---

## Podman vs Docker Commands

| Docker | Podman |
|--------|--------|
| `docker build` | `podman build` |
| `docker run` | `podman run` |
| `docker-compose up` | `podman-compose up` |
| `docker ps` | `podman ps` |
| `docker logs` | `podman logs` |
| `docker exec` | `podman exec` |

**Alias for convenience:**
```bash
alias docker=podman
alias docker-compose=podman-compose
```

---

## Rootless Containers

Podman runs rootless by default. To verify:

```bash
podman info | grep -i root
# Should show: rootless: true
```

Benefits:
- Enhanced security
- No daemon with root privileges
- User namespaces
- No setuid binaries

---

## Systemd Integration

Generate systemd service files:

```bash
# Generate service for ledgerlens-app
podman generate systemd --name ledgerlens-app --files --new

# Enable auto-start on boot
systemctl --user enable container-ledgerlens-app.service

# Start service
systemctl --user start container-ledgerlens-app.service

# Check status
systemctl --user status container-ledgerlens-app.service
```

---

## Volumes & Persistence

### List volumes:
```bash
podman volume ls
```

### Inspect volume:
```bash
podman volume inspect ledgerlens_postgres_data
```

### Backup database:
```bash
# Dump database
podman exec ledgerlens-db pg_dump -U ledgerlens ledgerlens > backup.sql

# Restore database
podman exec -i ledgerlens-db psql -U ledgerlens -d ledgerlens < backup.sql
```

### Backup uploads:
```bash
# Copy from container volume
podman cp ledgerlens-app:/app/uploads ./uploads-backup

# Or tar the volume
podman run --rm -v ledgerlens_uploads:/data -v $(pwd):/backup alpine tar czf /backup/uploads-backup.tar.gz /data
```

---

## Networking

### Bridge Network (default)
Containers can communicate by name on default bridge.

### Custom Network
```bash
# Create network
podman network create --subnet 10.89.0.0/24 ledgerlens-net

# Run containers on network
podman run --network ledgerlens-net ...
```

### Port Mapping
```bash
# Map host:container
-p 3000:3000  # App
-p 5432:5432  # Postgres
```

---

## Health Checks

### Check container health:
```bash
podman ps --format "table {{.Names}}\t{{.Status}}\t{{.Health}}"
```

### Manual health check:
```bash
# Database
podman exec ledgerlens-db pg_isready -U ledgerlens

# App
curl http://localhost:3000/api/health
```

---

## Troubleshooting

### View logs:
```bash
# All services
podman-compose logs -f

# Specific container
podman logs -f ledgerlens-app

# Last 100 lines
podman logs --tail 100 ledgerlens-app
```

### Enter container:
```bash
podman exec -it ledgerlens-app sh
```

### Check resources:
```bash
# Memory/CPU usage
podman stats

# Specific container
podman stats ledgerlens-app
```

### Reset everything:
```bash
# Stop and remove containers
podman-compose down -v

# Remove images
podman rmi ledgerlens

# Remove volumes
podman volume rm ledgerlens_postgres_data ledgerlens_uploads

# Rebuild
podman-compose up -d --build
```

---

## Production Deployment

### 1. Secure Environment Variables

```bash
# Use secrets instead of .env
podman secret create postgres_password /path/to/password
podman secret create nextauth_secret /path/to/secret
```

### 2. Resource Limits

```bash
podman run \
  --memory=2g \
  --cpus=1 \
  --pids-limit=100 \
  ...
```

### 3. Restart Policies

```bash
--restart=always        # Always restart
--restart=on-failure:3  # Restart on failure, max 3 attempts
--restart=unless-stopped  # Restart unless explicitly stopped
```

### 4. Logging

```bash
# JSON logs
--log-driver=journald

# Limit log size
--log-opt max-size=10m
```

---

## Performance Tips

1. **Use volumes for uploads** (not bind mounts in production)
2. **Enable connection pooling** for Postgres
3. **Use Redis** for session storage (add to compose file)
4. **Enable Next.js caching**
5. **Use CDN** for static assets
6. **Monitor with Prometheus** (optional)

---

## Monitoring

### Add Prometheus + Grafana (optional):

```yaml
# Add to docker-compose.yml
prometheus:
  image: prom/prometheus:latest
  ports:
    - "9090:9090"
  volumes:
    - ./prometheus.yml:/etc/prometheus/prometheus.yml

grafana:
  image: grafana/grafana:latest
  ports:
    - "3001:3000"
  volumes:
    - grafana_data:/var/lib/grafana
```

---

## Security Checklist

- [ ] Use strong passwords for Postgres
- [ ] Rotate NEXTAUTH_SECRET regularly
- [ ] Use encrypted volumes for sensitive data
- [ ] Run rootless containers
- [ ] Limit container resources
- [ ] Enable SELinux/AppArmor if available
- [ ] Use secrets management (Podman secrets, Vault)
- [ ] Keep base images updated
- [ ] Scan images for vulnerabilities (podman scan)
- [ ] Use read-only root filesystem where possible

---

## Next Steps

1. **Start services**: `podman-compose up -d`
2. **Run migrations**: `podman exec -i ledgerlens-db psql ...`
3. **Visit app**: http://localhost:3000
4. **Check logs**: `podman-compose logs -f`
5. **Upload documents**: Navigate to /workspace/documents
6. **Upload credit reports**: Navigate to /workspace/credit

---

## Additional Resources

- [Podman Documentation](https://docs.podman.io/)
- [Podman Compose](https://github.com/containers/podman-compose)
- [Container Best Practices](https://docs.podman.io/en/latest/markdown/podman-run.1.html)
- [Rootless Containers Guide](https://github.com/containers/podman/blob/main/docs/tutorials/rootless_tutorial.md)

---

**Status**: ✅ Ready for production deployment with Podman!
