FROM node:20-alpine AS builder
RUN apk add --no-cache python3 make g++
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-optional --ignore-scripts && \
    npm rebuild better-sqlite3 && \
    npm cache clean --force

FROM node:20-alpine AS minifier
RUN npm install -g terser csso-cli
WORKDIR /src
COPY public/ ./public/
RUN terser public/js/app.js -c -o public/js/app.js && \
    csso public/css/app.css -o public/css/app.css

FROM node:20-alpine
RUN apk add --no-cache tini && \
    addgroup -g 1001 -S ddns && \
    adduser -u 1001 -S ddns -G ddns

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY package.json ./
COPY server/ ./server/
COPY --from=minifier /src/public/ ./public/
COPY locales/ ./locales/

RUN mkdir -p /app/data && chown -R ddns:ddns /app

USER ddns

ENV NODE_ENV=production
ENV DDNS_PORT=3000
ENV DDNS_DATA_DIR=/app/data

EXPOSE 3000

VOLUME ["/app/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:${DDNS_PORT}/health || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "--dns-result-order=ipv4first", "server/server.js"]
