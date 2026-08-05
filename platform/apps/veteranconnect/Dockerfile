# Runtime image for restored VeteransConnect (dist + server only; SPA source missing)
FROM node:22-alpine

WORKDIR /app

RUN apk add --no-cache libc6-compat \
  && npm install -g tsx@4.19.3

COPY package.json ./
# Install production runtime deps only
RUN npm install --omit=dev @neondatabase/serverless@0.10.4 cors@2.8.5 express@4.21.2 \
  && npm install --omit=dev typescript@5.8.2 @types/express@4.17.21 @types/cors@2.8.17 @types/node@24.13.3

COPY server ./server
COPY dist ./dist

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

USER node
CMD ["node", "--import", "tsx", "server/index.ts"]
