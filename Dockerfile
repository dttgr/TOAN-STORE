# 1. Install dependencies
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json package-lock.json* ./
RUN npm ci

# 2. Build application
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
# Uncomment the following line in case you want to disable telemetry during the build.
ENV NEXT_TELEMETRY_DISABLED=1

# Tăng giới hạn bộ nhớ cho Node.js khi build (khắc phục lỗi Out of Memory)
ENV NODE_OPTIONS="--max-old-space-size=3072"
ENV DISABLE_PWA=true

# Disable Sentry source map upload during Docker build (prevents build hang)
# Sentry plugin will skip upload when SENTRY_AUTH_TOKEN is empty
ENV SENTRY_AUTH_TOKEN=""
ENV NEXT_PUBLIC_SENTRY_DSN=""

# Dummy env vars for build phase to satisfy validator and pre-rendering
ENV DB_HOST=localhost
ENV DB_PORT=3306
ENV DB_USER=root
ENV DB_NAME=toan_store
ENV JWT_SECRET=dummy_secret_dummy_secret_dummy_secret_32
ENV REFRESH_TOKEN_SECRET=dummy_secret_dummy_secret_dummy_secret_32
ENV ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
ENV REDIS_HOST=localhost
ENV REDIS_PORT=6379
ENV GEMINI_API_KEY=dummy
ENV NEXT_PUBLIC_APP_URL=http://localhost:3000
ENV CRON_SECRET=dummy_secret_dummy_secret_16
ENV NEXT_PHASE=phase-production-build

RUN npm run build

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
