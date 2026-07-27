# Docker Setup for LedgerLens

## Quick Start

### Build and Run with Docker Compose

```bash
# Build and start the container
docker-compose up --build

# Run in detached mode
docker-compose up -d

# Stop the container
docker-compose down
```

The app will be available at: **http://localhost:3001**

### Build Docker Image Manually

```bash
# From the repository root
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform

# Build the image
docker build -f platform/apps/ledgerlens/Dockerfile -t ledgerlens:latest .

# Run the container
docker run -p 3001:3001 --env-file platform/apps/ledgerlens/.env.local ledgerlens:latest
```

## Environment Variables

Make sure your `.env.local` file is properly configured with:
- `DATABASE_URL` - Neon PostgreSQL connection string (pooled)
- `DATABASE_URL_UNPOOLED` - Direct connection for migrations
- `AUTH_SECRET` - NextAuth secret
- `AUTH_OKTA_ID` - Okta OAuth client ID
- `AUTH_OKTA_SECRET` - Okta OAuth client secret
- `AUTH_OKTA_ISSUER` - Okta OAuth issuer URL

## Production Deployment

### Push to Docker Registry

```bash
# Tag the image
docker tag ledgerlens:latest your-registry/ledgerlens:latest

# Push to registry
docker push your-registry/ledgerlens:latest
```

### Run in Production

```bash
docker run -d \
  -p 3001:3001 \
  --name ledgerlens \
  --restart unless-stopped \
  --env-file .env.production \
  your-registry/ledgerlens:latest
```

## Troubleshooting

### View Logs
```bash
docker-compose logs -f
```

### Access Container Shell
```bash
docker-compose exec ledgerlens sh
```

### Rebuild Without Cache
```bash
docker-compose build --no-cache
```

## Architecture

The Dockerfile uses a multi-stage build:
1. **deps**: Installs dependencies from the monorepo
2. **builder**: Builds the Next.js application with standalone output
3. **runner**: Minimal production image with only necessary files

Total image size: ~200MB
