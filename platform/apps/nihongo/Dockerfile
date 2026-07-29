# Stage 1: Dependencies
FROM node:20-alpine AS deps
RUN corepack enable && corepack prepare pnpm@9.4.0 --activate
WORKDIR /workspace

# Copy root workspace files
COPY platform/pnpm-lock.yaml platform/package.json platform/pnpm-workspace.yaml ./platform/

# Copy package.json files needed for workspace resolution
COPY platform/apps/nihongo/package.json ./platform/apps/nihongo/
COPY platform/packages/auth-line/package.json ./platform/packages/auth-line/
COPY platform/packages/profile-client/package.json ./platform/packages/profile-client/
COPY platform/packages/config/package.json ./platform/packages/config/

# Install dependencies (skip husky prepare)
WORKDIR /workspace/platform
ENV HUSKY=0
ENV CI=true
RUN pnpm install --frozen-lockfile --filter @platform/nihongo...

# Stage 2: Builder
FROM node:20-alpine AS builder
RUN corepack enable && corepack prepare pnpm@9.4.0 --activate
WORKDIR /workspace

# Copy dependencies from deps stage
COPY --from=deps /workspace/platform/node_modules ./platform/node_modules
COPY --from=deps /workspace/platform/apps/nihongo/node_modules ./platform/apps/nihongo/node_modules

# Copy workspace metadata + source
COPY platform/pnpm-lock.yaml platform/package.json platform/pnpm-workspace.yaml ./platform/
COPY platform/packages/auth-line/ ./platform/packages/auth-line/
COPY platform/packages/profile-client/ ./platform/packages/profile-client/
COPY platform/packages/config/ ./platform/packages/config/
COPY platform/apps/nihongo/ ./platform/apps/nihongo/

# Standalone output for Docker
ENV DOCKER_BUILD=true
ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /workspace/platform/apps/nihongo
RUN pnpm build

# Stage 3: Runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /workspace/platform/apps/nihongo/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /workspace/platform/apps/nihongo/.next/static ./apps/nihongo/.next/static
COPY --from=builder --chown=nextjs:nodejs /workspace/platform/apps/nihongo/public ./apps/nihongo/public

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "apps/nihongo/server.js"]
