# Next.js production image for LedgerLens (monorepo build)
FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.4.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages ./packages
COPY apps/ledgerlens/package.json ./apps/ledgerlens/package.json
RUN pnpm install --filter @platform/ledgerlens... --frozen-lockfile

FROM base AS builder
COPY --from=deps /app /app
COPY apps/ledgerlens ./apps/ledgerlens
COPY packages ./packages
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
ARG OKTA_ORG_URL
ARG OKTA_ISSUER
ARG OKTA_CLIENT_ID
ARG OKTA_CLIENT_SECRET
ARG OKTA_SCOPES="openid profile email"
ARG AUTH_SECRET=docker-dev-secret-change-me
ARG AUTH_URL=http://localhost:3001
ARG NEXTAUTH_URL=http://localhost:3001
ENV NEXT_TELEMETRY_DISABLED=1
ENV DOCKER_BUILD=1
ENV AUTH_SECRET=$AUTH_SECRET
ENV AUTH_URL=$AUTH_URL
ENV NEXTAUTH_URL=$NEXTAUTH_URL
ENV OKTA_ORG_URL=$OKTA_ORG_URL
ENV OKTA_ISSUER=$OKTA_ISSUER
ENV OKTA_CLIENT_ID=$OKTA_CLIENT_ID
ENV OKTA_CLIENT_SECRET=$OKTA_CLIENT_SECRET
ENV OKTA_SCOPES=$OKTA_SCOPES
ENV DATABASE_URL=postgresql://ledgerlens:ledgerlens@localhost:5432/ledgerlens
WORKDIR /app/apps/ledgerlens
RUN pnpm exec next build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3001
ENV HOSTNAME=0.0.0.0
# AUTH_SECRET must come from runtime env (.env / compose). Do not hardcode here —
# a baked placeholder breaks session cookie verify and leaves the UI on "Sign In".
ENV DATABASE_URL=postgresql://ledgerlens:ledgerlens@localhost:5432/ledgerlens

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/ledgerlens/public ./apps/ledgerlens/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/ledgerlens/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/ledgerlens/.next/static ./apps/ledgerlens/.next/static

USER nextjs
EXPOSE 3001
CMD ["node", "apps/ledgerlens/server.js"]
