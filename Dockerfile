# syntax=docker/dockerfile:1
#
# Sengaja HANYA 2 stage karena SnapDeploy free (Small 512 MB)
# membatasi Dockerfile maksimal 2 stage.
#
# Stage 1: builder  -> install deps, generate Prisma, next build
# Stage 2: runner   -> copy output standalone saja (image kecil)
#
# Migrasi DB TIDAK dijalankan di image ini. Jalankan dari lokal/CI:
#   DATABASE_URL='...' npx prisma migrate deploy
# (untuk Dokploy lihat Dockerfile.migrate)

FROM node:22-alpine AS builder
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# NEXT_PUBLIC_* di-bake saat build; SnapDeploy meneruskannya sebagai build arg.
ARG NEXT_PUBLIC_APP_URL
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL

COPY package.json package-lock.json ./
# Lewati postinstall (`prisma generate`) karena schema belum ikut ter-copy.
RUN npm ci --ignore-scripts
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runner
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# PORT sengaja tidak di-set: platform (SnapDeploy/Dokploy) menyuntikkan PORT sendiri.

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

# Paksa bind ke 0.0.0.0. ENV HOSTNAME bisa dioverride oleh platform,
# sehingga diset di CMD agar server bisa dijangkau health check/load balancer.
# PORT dihormati bila disuntikkan platform; default 3000.
CMD ["sh", "-c", "export HOSTNAME=0.0.0.0; export PORT=${PORT:-3000}; exec node server.js"]
