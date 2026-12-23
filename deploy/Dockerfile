# Builds and starts CertWatch directly from the source code; used by deploy/compose.yaml.
FROM node:24-trixie-slim AS base
# Prisma needs OpenSSL, TLS needs CA certificates and concurrently uses ps.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates procps \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS build
# npm compiles better-sqlite3 with these tools if its prebuilt file cannot be downloaded.
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1 DATABASE_URL=file:/tmp/build.db
COPY . ./
RUN npm ci && npm run build && node scripts/package-standalone.mjs
# Both stages use the same system, so native modules can be copied without the build tools.
RUN cd .artifacts/standalone && npm ci --omit=dev

FROM base
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 DATABASE_URL=file:/data/certwatch.db
COPY --from=build /app/.artifacts/standalone/ ./
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 3000
VOLUME ["/data"]
CMD ["sh", "scripts/start-production.sh"]
