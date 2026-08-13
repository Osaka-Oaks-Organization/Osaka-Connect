# Production Deployment Guide

**Deploy Veterans Platform with Docker**

---

## Quick Start (5 Commands)

```bash
# 1. Copy environment template
cp env.production.template .env.production

# 2. Edit with your secrets
nano .env.production

# 3. Run database migration
docker compose -f docker-compose.prod.yml up -d postgres
sleep 10
docker compose -f docker-compose.prod.yml exec postgres psql -U vc_user -d veteransconnect -f /docker-entrypoint-initdb.d/001_enhanced_architecture.sql

# 4. Start all services
docker compose -f docker-compose.prod.yml up -d

# 5. Verify
docker compose -f docker-compose.prod.yml ps
curl http://localhost:3003/api/health?detailed=true
```

---

## Prerequisites

### System Requirements

- **CPU**: 4+ cores recommended
- **RAM**: 8GB minimum, 16GB recommended
- **Disk**: 50GB minimum, SSD recommended
- **OS**: Linux (Ubuntu 22.04 LTS recommended)

### Software

```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.24.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify
docker --version
docker-compose --version
```

---

## Step 1: Environment Configuration (10 minutes)

### Generate Secrets

```bash
# PostgreSQL password
export POSTGRES_PASSWORD=$(openssl rand -base64 32)

# Session secret
export SESSION_SECRET=$(openssl rand -base64 64)

# Meilisearch master key
export MEILISEARCH_MASTER_KEY=$(openssl rand -base64 32)

# MinIO password
export MINIO_ROOT_PASSWORD=$(openssl rand -base64 24)

# Keycloak admin password
export KEYCLOAK_ADMIN_PASSWORD=$(openssl rand -base64 24)

# Save to file
cat > .env.production <<EOF
# Generated secrets
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
SESSION_SECRET=${SESSION_SECRET}
MEILISEARCH_MASTER_KEY=${MEILISEARCH_MASTER_KEY}
MINIO_ROOT_PASSWORD=${MINIO_ROOT_PASSWORD}
KEYCLOAK_ADMIN_PASSWORD=${KEYCLOAK_ADMIN_PASSWORD}
EOF

# Add template content
cat env.production.template >> .env.production
```

### Configure Identity Providers

#### Keycloak (Internal)

```bash
# Add to .env.production
KEYCLOAK_URL=http://keycloak:8080
KEYCLOAK_REALM=osaka-oaks
KEYCLOAK_CLIENT_ID=veteransconnect
KEYCLOAK_CLIENT_SECRET=<generate-in-keycloak-ui>
KEYCLOAK_HOSTNAME=auth.yourdomain.com
```

#### Login.gov (Veterans)

1. Register at https://dashboard.int.identitysandbox.gov (sandbox)
2. Or https://dashboard.login.gov (production)
3. Configure:
   - Redirect URI: `https://yourdomain.com/api/auth/login-gov/callback`
   - Logout URI: `https://yourdomain.com`
   - IAL: 2 (identity verification required)
   - AAL: 2 (MFA required)

```bash
# Add to .env.production
LOGIN_GOV_CLIENT_ID=urn:gov:gsa:openidconnect:your-app
LOGIN_GOV_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
LOGIN_GOV_ENV=production
```

#### Okta (Optional - Workforce)

```bash
# Add to .env.production
OKTA_ORG_URL=https://your-org.okta.com
OKTA_CLIENT_ID=0oa...
OKTA_CLIENT_SECRET=...
```

---

## Step 2: DNS Configuration

Point your domains to the server:

```
A     veteransconnect.osakaoaks.com  →  YOUR_SERVER_IP
A     auth.osakaoaks.com             →  YOUR_SERVER_IP
A     storage.osakaoaks.com          →  YOUR_SERVER_IP
```

---

## Step 3: SSL Certificates (Let's Encrypt)

### Using Certbot

```bash
# Install Certbot
sudo apt install certbot

# Get certificates
sudo certbot certonly --standalone -d veteransconnect.osakaoaks.com -d auth.osakaoaks.com -d storage.osakaoaks.com

# Copy to nginx directory
sudo mkdir -p ssl
sudo cp /etc/letsencrypt/live/veteransconnect.osakaoaks.com/fullchain.pem ssl/
sudo cp /etc/letsencrypt/live/veteransconnect.osakaoaks.com/privkey.pem ssl/

# Set permissions
sudo chown -R $USER:$USER ssl/
chmod 600 ssl/privkey.pem
```

### Auto-renewal

```bash
# Add to crontab
(crontab -l 2>/dev/null; echo "0 3 * * * certbot renew --quiet && docker compose -f /path/to/docker-compose.prod.yml restart nginx") | crontab -
```

---

## Step 4: Start Services (15 minutes)

### Start Database First

```bash
# Start PostgreSQL
docker compose -f docker-compose.prod.yml up -d postgres

# Wait for it to be ready
docker compose -f docker-compose.prod.yml logs -f postgres

# Look for: "database system is ready to accept connections"
```

### Run Database Migration

```bash
# Run migration
docker compose -f docker-compose.prod.yml exec postgres psql -U vc_user -d veteransconnect -f /docker-entrypoint-initdb.d/001_enhanced_architecture.sql

# Verify tables
docker compose -f docker-compose.prod.yml exec postgres psql -U vc_user -d veteransconnect -c "\dt"

# Should see: organizations, users, roles, permissions, etc.
```

### Start Keycloak

```bash
# Start Keycloak
docker compose -f docker-compose.prod.yml up -d keycloak

# Wait for startup (2-3 minutes)
docker compose -f docker-compose.prod.yml logs -f keycloak

# Look for: "Running the server in production mode"

# Verify
curl http://localhost:8080/health/ready
```

### Start Remaining Services

```bash
# Start all other services
docker compose -f docker-compose.prod.yml up -d

# Check status
docker compose -f docker-compose.prod.yml ps

# All services should be "Up" and "healthy"
```

---

## Step 5: Configure Keycloak (10 minutes)

### Access Admin Console

```bash
# Open in browser
open http://localhost:8080

# Or if on remote server, create SSH tunnel first:
ssh -L 8080:localhost:8080 user@your-server
```

### Initial Setup

1. **Login**
   - Username: `admin`
   - Password: (from `.env.production`)

2. **Create Realm**
   - Click "Create realm"
   - Name: `osaka-oaks`
   - Click "Create"

3. **Create Client**
   - Go to "Clients" → "Create client"
   - Client ID: `veteransconnect`
   - Client authentication: **ON**
   - Authorization: **OFF**
   - Standard flow: **ON**
   - Direct access grants: **ON**
   - Click "Next"

4. **Configure URLs**
   - Root URL: `https://veteransconnect.osakaoaks.com`
   - Valid redirect URIs: `https://veteransconnect.osakaoaks.com/api/auth/keycloak/callback`
   - Web origins: `https://veteransconnect.osakaoaks.com`
   - Click "Save"

5. **Get Client Secret**
   - Go to "Credentials" tab
   - Copy "Client secret"
   - Add to `.env.production`:
     ```bash
     KEYCLOAK_CLIENT_SECRET=<paste-secret-here>
     ```

6. **Create Test User**
   - Go to "Users" → "Add user"
   - Username: `admin`
   - Email: `admin@osakaoaks.com`
   - Email verified: **ON**
   - Click "Create"
   - Go to "Credentials" tab
   - Set password
   - Temporary: **OFF**
   - Click "Set password"

### Restart App with Keycloak Secret

```bash
# Update environment
docker compose -f docker-compose.prod.yml down veterans-app
docker compose -f docker-compose.prod.yml up -d veterans-app

# Verify
docker compose -f docker-compose.prod.yml logs -f veterans-app
```

---

## Step 6: Configure MinIO (5 minutes)

### Create Buckets

```bash
# Access MinIO console
open http://localhost:9001

# Login with credentials from .env.production

# Or use CLI
docker compose -f docker-compose.prod.yml exec minio mc alias set local http://localhost:9000 minioadmin ${MINIO_ROOT_PASSWORD}

# Create bucket
docker compose -f docker-compose.prod.yml exec minio mc mb local/veterans-documents

# Set public read policy (for public documents)
docker compose -f docker-compose.prod.yml exec minio mc anonymous set download local/veterans-documents/public/

# Verify
docker compose -f docker-compose.prod.yml exec minio mc ls local/
```

---

## Step 7: Start Nginx (Optional)

```bash
# Start nginx reverse proxy
docker compose -f docker-compose.prod.yml --profile with-nginx up -d nginx

# Check logs
docker compose -f docker-compose.prod.yml logs -f nginx

# Verify
curl https://veteransconnect.osakaoaks.com/health
```

---

## Step 8: Verification (5 minutes)

### Health Checks

```bash
# Basic health
curl http://localhost:3003/api/health

# Detailed health (all services)
curl http://localhost:3003/api/health?detailed=true

# Expected output:
{
  "ok": true,
  "timestamp": "2026-08-04T15:49:00.000Z",
  "app": "veterans",
  "version": "1.0.0",
  "uptime": 123.45,
  "checks": {
    "database": { "status": "ok", "latency": 5 },
    "redis": { "status": "ok", "latency": 2 },
    "meilisearch": { "status": "ok" },
    "minio": { "status": "ok" }
  }
}
```

### Service Status

```bash
# Check all containers
docker compose -f docker-compose.prod.yml ps

# Should see all services as "Up (healthy)"

# Check logs
docker compose -f docker-compose.prod.yml logs --tail=50 veterans-app
```

### Test Authentication

```bash
# Test Keycloak login
open https://veteransconnect.osakaoaks.com/api/auth/keycloak/login

# Should redirect to Keycloak login page
# Login with test user
# Should redirect back to app dashboard
```

### Database Verification

```bash
# Connect to database
docker compose -f docker-compose.prod.yml exec postgres psql -U vc_user -d veteransconnect

# Check users
SELECT * FROM users;

# Check roles
SELECT * FROM roles;

# Check permissions
SELECT * FROM permissions;

# Exit
\q
```

---

## Monitoring

### View Logs

```bash
# All services
docker compose -f docker-compose.prod.yml logs -f

# Specific service
docker compose -f docker-compose.prod.yml logs -f veterans-app

# With timestamps
docker compose -f docker-compose.prod.yml logs -f -t veterans-app
```

### Resource Usage

```bash
# Container stats
docker stats

# Disk usage
docker system df

# Detailed disk usage
docker system df -v
```

### Health Monitoring

```bash
# Set up monitoring endpoint
curl -f http://localhost:3003/api/health || exit 1

# Add to cron for alerts
(crontab -l 2>/dev/null; echo "*/5 * * * * curl -f http://localhost:3003/api/health || echo 'Veterans app is down!' | mail -s 'Alert' admin@osakaoaks.com") | crontab -
```

---

## Backup & Recovery

### Database Backup

```bash
# Manual backup
docker compose -f docker-compose.prod.yml exec postgres pg_dump -U vc_user veteransconnect > backup_$(date +%Y%m%d_%H%M%S).sql

# Automated daily backup
cat > /usr/local/bin/backup-veterans-db <<'EOF'
#!/bin/bash
BACKUP_DIR="/backups/veterans"
mkdir -p $BACKUP_DIR
FILENAME="$BACKUP_DIR/veterans_$(date +%Y%m%d_%H%M%S).sql.gz"
docker compose -f /path/to/docker-compose.prod.yml exec -T postgres pg_dump -U vc_user veteransconnect | gzip > $FILENAME
# Keep only last 30 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete
EOF

chmod +x /usr/local/bin/backup-veterans-db

# Add to cron (daily at 2am)
(crontab -l 2>/dev/null; echo "0 2 * * * /usr/local/bin/backup-veterans-db") | crontab -
```

### Restore from Backup

```bash
# Stop app
docker compose -f docker-compose.prod.yml stop veterans-app

# Restore
gunzip -c backup_20260804_020000.sql.gz | docker compose -f docker-compose.prod.yml exec -T postgres psql -U vc_user -d veteransconnect

# Restart app
docker compose -f docker-compose.prod.yml start veterans-app
```

### Volume Backup

```bash
# Backup all volumes
docker run --rm \
  -v veterans_postgres_data:/source:ro \
  -v $(pwd)/backups:/backup \
  alpine tar -czf /backup/postgres_data_$(date +%Y%m%d).tar.gz -C /source .

# Backup MinIO data
docker run --rm \
  -v veterans_minio_data:/source:ro \
  -v $(pwd)/backups:/backup \
  alpine tar -czf /backup/minio_data_$(date +%Y%m%d).tar.gz -C /source .
```

---

## Troubleshooting

### Container Won't Start

```bash
# Check logs
docker compose -f docker-compose.prod.yml logs service-name

# Check resource constraints
docker stats

# Check disk space
df -h

# Remove old images
docker image prune -a
```

### Database Connection Issues

```bash
# Test connection from app container
docker compose -f docker-compose.prod.yml exec veterans-app sh -c 'nc -zv postgres 5432'

# Check PostgreSQL logs
docker compose -f docker-compose.prod.yml logs postgres | grep ERROR

# Verify credentials
docker compose -f docker-compose.prod.yml exec postgres psql -U vc_user -d veteransconnect -c "SELECT 1"
```

### Keycloak Issues

```bash
# Check Keycloak logs
docker compose -f docker-compose.prod.yml logs keycloak | grep ERROR

# Verify database connection
docker compose -f docker-compose.prod.yml exec keycloak sh -c 'nc -zv postgres 5432'

# Reset admin password
docker compose -f docker-compose.prod.yml exec keycloak /opt/keycloak/bin/kcadm.sh set-password --username admin --new-password newpassword
```

### Performance Issues

```bash
# Check resource usage
docker stats

# Increase container resources
docker compose -f docker-compose.prod.yml up -d --scale veterans-app=2

# Check slow queries
docker compose -f docker-compose.prod.yml exec postgres psql -U vc_user -d veteransconnect -c "SELECT query, mean_exec_time FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 10"
```

---

## Scaling

### Horizontal Scaling

```bash
# Add more app instances
docker compose -f docker-compose.prod.yml up -d --scale veterans-app=3

# Load balancer (nginx) will distribute traffic
```

### Vertical Scaling

Edit `docker-compose.prod.yml`:

```yaml
services:
  veterans-app:
    deploy:
      resources:
        limits:
          cpus: '2.0'
          memory: 4G
        reservations:
          cpus: '1.0'
          memory: 2G
```

---

## Security Hardening

### Firewall Configuration

```bash
# Allow only necessary ports
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS
sudo ufw enable
```

### Docker Security

```bash
# Run security scan
docker scan veterans-app:latest

# Update base images regularly
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

### Secrets Management

Use Docker secrets instead of environment variables:

```bash
# Create secrets
echo "$POSTGRES_PASSWORD" | docker secret create postgres_password -
echo "$SESSION_SECRET" | docker secret create session_secret -

# Update docker-compose.prod.yml to use secrets
```

---

## Updates & Maintenance

### Update Application

```bash
# Pull latest code
git pull origin main

# Rebuild image
docker compose -f docker-compose.prod.yml build veterans-app

# Zero-downtime deployment
docker compose -f docker-compose.prod.yml up -d --no-deps --build veterans-app

# Verify
curl http://localhost:3003/api/health
```

### Update Services

```bash
# Pull latest images
docker compose -f docker-compose.prod.yml pull

# Restart services one by one
docker compose -f docker-compose.prod.yml up -d --no-deps postgres
sleep 10
docker compose -f docker-compose.prod.yml up -d --no-deps keycloak
sleep 30
docker compose -f docker-compose.prod.yml up -d --no-deps veterans-app
```

---

## Production Checklist

### Before Go-Live

- [ ] DNS configured and propagated
- [ ] SSL certificates installed and valid
- [ ] All secrets generated and unique
- [ ] Database migration completed
- [ ] Keycloak realm and client configured
- [ ] Test user created and verified
- [ ] MinIO buckets created
- [ ] Health checks passing
- [ ] Backups configured
- [ ] Monitoring alerts set up
- [ ] Firewall rules configured
- [ ] Load testing completed
- [ ] Security scan passed

### Post-Deploy

- [ ] Monitor logs for errors
- [ ] Verify authentication flows
- [ ] Test all identity providers
- [ ] Check database performance
- [ ] Monitor resource usage
- [ ] Verify backup system
- [ ] Test restore procedure
- [ ] Document custom configurations
- [ ] Train support team
- [ ] Update runbook

---

## Quick Commands Reference

```bash
# Start all services
docker compose -f docker-compose.prod.yml up -d

# Stop all services
docker compose -f docker-compose.prod.yml down

# Restart specific service
docker compose -f docker-compose.prod.yml restart veterans-app

# View logs
docker compose -f docker-compose.prod.yml logs -f

# Execute command in container
docker compose -f docker-compose.prod.yml exec veterans-app sh

# Database shell
docker compose -f docker-compose.prod.yml exec postgres psql -U vc_user -d veteransconnect

# Backup database
docker compose -f docker-compose.prod.yml exec postgres pg_dump -U vc_user veteransconnect > backup.sql

# Health check
curl http://localhost:3003/api/health?detailed=true

# Container stats
docker stats
```

---

**Status:** ✅ Production-ready deployment guide  
**Last Updated:** 2026-08-04  
**Support:** See `README.md` for additional documentation
