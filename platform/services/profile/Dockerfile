FROM node:20-alpine
WORKDIR /srv

RUN corepack enable && corepack prepare pnpm@9.4.0 --activate

COPY package.json ./
# tsx is a devDependency; install it before NODE_ENV=production.
RUN pnpm install --no-frozen-lockfile

COPY tsconfig.json ./
COPY src ./src
COPY schema ./schema

ENV NODE_ENV=production
ENV PORT=8787
EXPOSE 8787

CMD ["pnpm", "start"]
