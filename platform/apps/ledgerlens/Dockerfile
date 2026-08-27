# Stage 1: Dependencies
FROM node:20-alpine AS deps
RUN corepack enable && corepack prepare pnpm@9.4.0 --activate
WORKDIR /workspace/platform

COPY platform/pnpm-lock.yaml platform/package.json platform/pnpm-workspace.yaml ./

# Only this app + packages. Copying other apps (e.g. swf-portal) makes
# --frozen-lockfile fail when those package.json files are ahead of the lockfile.
COPY platform/apps/ledgerlens/package.json ./apps/ledgerlens/
COPY platform/packages ./packages

RUN pnpm install --frozen-lockfile --filter @platform/ledgerlens...

# Stage 2: Builder
FROM node:20-alpine AS builder
RUN corepack enable && corepack prepare pnpm@9.4.0 --activate
WORKDIR /workspace/platform

COPY --from=deps /workspace/platform /workspace/platform
COPY platform/pnpm-lock.yaml platform/package.json platform/pnpm-workspace.yaml platform/tsconfig.json ./
COPY platform/packages/ ./packages/
COPY platform/apps/ledgerlens/ ./apps/ledgerlens/

ENV DOCKER_BUILD=true

# va-api publishes from dist/, which the repo .dockerignore excludes.
WORKDIR /workspace/platform
RUN pnpm --filter @platform/va-api build

WORKDIR /workspace/platform/apps/ledgerlens
RUN pnpm build
RUN mkdir -p public

# Stage 3: Runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs \
    && apk add --no-cache wget

COPY --from=builder --chown=nextjs:nodejs /workspace/platform/apps/ledgerlens/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /workspace/platform/apps/ledgerlens/.next/static ./apps/ledgerlens/.next/static
COPY --from=builder --chown=nextjs:nodejs /workspace/platform/apps/ledgerlens/public ./apps/ledgerlens/public

USER nextjs

EXPOSE 3001

ENV PORT=3001
ENV HOSTNAME="0.0.0.0"

CMD ["node", "apps/ledgerlens/server.js"]
