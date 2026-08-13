# Docker Setup for Veterans App

## Quick Start

### Development Mode (Hot Reload)

```bash
# Start development server with live reload
docker-compose -f docker-compose.dev.yml up

# Or run in background
docker-compose -f docker-compose.dev.yml up -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Stop
docker-compose -f docker-compose.dev.yml down
```

The app will be available at: http://localhost:3003

### Production Mode

```bash
# Build and start production container
docker-compose up --build

# Stop
docker-compose down
```

## Features

### Development Container

- **Hot Module Replacement (HMR)**: Changes to code are reflected immediately
- **Volume Mounts**: Source code is mounted from host for live editing
- **Port**: 3003

### Production Container

- **Multi-stage build**: Optimized for size and security
- **Standalone output**: Includes only necessary files
- **Non-root user**: Runs as `nextjs` user for security

## Troubleshooting

### Rebuild from scratch

```bash
# Development
docker-compose -f docker-compose.dev.yml build --no-cache

# Production
docker-compose build --no-cache
```

### Clean up volumes

```bash
docker-compose -f docker-compose.dev.yml down -v
docker-compose down -v
```

### Check container logs

```bash
docker logs veterans-dev
docker logs veterans-prod
```

### Health check

```bash
curl http://localhost:3003/api/health
```

## Environment Variables

Create a `.env.local` file with your configuration:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your values.
