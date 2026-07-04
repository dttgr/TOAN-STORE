# 1. Install dependencies
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json package-lock.json* ./
RUN npm config set fetch-retries 5 \
  && npm config set fetch-retry-mintimeout 20000 \
  && npm config set fetch-retry-maxtimeout 120000 \
  && npm ci

# 2. Build application
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
# Uncomment the following line in case you want to disable telemetry during the build.
ENV NEXT_TELEMETRY_DISABLED=1

# [I2 FIX] Tăng giới hạn bộ nhớ cho Node.js khi build (khắc phục lỗi Out of Memory)
ENV NODE_OPTIONS="--max-old-space-size=2048"
ENV DISABLE_PWA=true

# Runtime secrets are supplied by docker-compose or the deployment platform.
# Build-time code must tolerate missing secrets during static generation.
ARG NEXT_PUBLIC_BANK_ID=MB
ARG NEXT_PUBLIC_BANK_ACCOUNT_NUMBER
ARG NEXT_PUBLIC_BANK_ACCOUNT_NAME="TOAN Store"

ENV NEXT_PUBLIC_APP_URL=http://localhost:3000
ENV NEXT_PUBLIC_BANK_ID=$NEXT_PUBLIC_BANK_ID
ENV NEXT_PUBLIC_BANK_ACCOUNT_NUMBER=$NEXT_PUBLIC_BANK_ACCOUNT_NUMBER
ENV NEXT_PUBLIC_BANK_ACCOUNT_NAME=$NEXT_PUBLIC_BANK_ACCOUNT_NAME
ENV MEILISEARCH_HOST=http://localhost:7700
ENV NEXT_PHASE=phase-production-build

# Dummy values for build phase validation (actual runtime values will be injected by docker-compose)
ENV DB_HOST=localhost
ENV DB_USER=dummy
ENV DB_PASSWORD=dummy
ENV DB_NAME=dummy
ENV JWT_SECRET=dummy_jwt_secret_key_minimum_32_characters_long
ENV REFRESH_TOKEN_SECRET=dummy_refresh_token_secret_key_minimum_32_characters_long
ENV ENCRYPTION_KEY=0000000000000000000000000000000000000000000000000000000000000000
ENV REDIS_HOST=localhost
ENV REDIS_PASSWORD=dummy

RUN npm run build:docker

# 3. Production image
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Note: server.js is created by next build from the standalone output
# https://nextjs.org/docs/pages/api-reference/next-config-js/output
CMD ["node", "server.js"]
