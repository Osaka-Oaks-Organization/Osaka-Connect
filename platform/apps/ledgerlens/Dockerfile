# Stage 1: Dependencies
FROM node:20-alpine AS deps
RUN corepack enable && corepack prepare pnpm@9.4.0 --activate
WORKDIR /workspace

# Copy root workspace files
COPY platform/pnpm-lock.yaml platform/package.json platform/pnpm-workspace.yaml ./platform/

# Copy all package.json files for workspace resolution
COPY platform/apps/ledgerlens/package.json ./platform/apps/ledgerlens/
COPY platform/packages/auth-okta/package.json ./platform/packages/auth-okta/
COPY platform/packages/auth-federal/package.json ./platform/packages/auth-federal/
COPY platform/packages/profile-client/package.json ./platform/packages/profile-client/
COPY platform/packages/va-api/package.json ./platform/packages/va-api/
COPY platform/packages/credit-score/package.json ./platform/packages/credit-score/
COPY platform/packages/fcra-rules/package.json ./platform/packages/fcra-rules/
COPY platform/packages/config/package.json ./platform/packages/config/

# Install dependencies
WORKDIR /workspace/platform
RUN pnpm install --frozen-lockfile

# Stage 2: Builder
FROM node:20-alpine AS builder
RUN corepack enable && corepack prepare pnpm@9.4.0 --activate
WORKDIR /workspace

# Copy dependencies from deps stage
COPY --from=deps /workspace/platform/node_modules ./platform/node_modules
COPY --from=deps /workspace/platform/apps/ledgerlens/node_modules ./platform/apps/ledgerlens/node_modules

# Copy all source code
COPY platform/packages/ ./platform/packages/
COPY platform/apps/ledgerlens/ ./platform/apps/ledgerlens/

# Set environment variable for Docker build
ENV DOCKER_BUILD=true

# Build the app
WORKDIR /workspace/platform/apps/ledgerlens
RUN pnpm build

# Stage 3: Runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy built files
COPY --from=builder --chown=nextjs:nodejs /workspace/platform/apps/ledgerlens/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /workspace/platform/apps/ledgerlens/.next/static ./platform/apps/ledgerlens/.next/static
COPY --from=builder --chown=nextjs:nodejs /workspace/platform/apps/ledgerlens/public ./platform/apps/ledgerlens/public

USER nextjs

EXPOSE 3001

ENV PORT=3001
ENV HOSTNAME="0.0.0.0"

CMD ["node", "platform/apps/ledgerlens/server.js"]
