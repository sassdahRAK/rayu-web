# Monorepo-aware Dockerfile for apps/web (rayucode.com).
# Build context must be the repo ROOT so Turborepo can resolve packages/shared.
#
#   docker build -f apps/web/Dockerfile \
#     --build-arg NEXTAUTH_SECRET=... \
#     ... \
#     -t rayu-web .
#
# In Coolify: set "Base Directory" to / (repo root) and "Dockerfile" to apps/web/Dockerfile.

# ---- Builder ----
FROM node:20-alpine AS builder
WORKDIR /app

ENV NODE_ENV=development

# Copy all workspace package.json files BEFORE npm install so npm resolves
# workspace dependencies (apps/web, apps/admin, packages/shared) correctly.
COPY package.json package-lock.json* ./
COPY apps/web/package.json ./apps/web/
COPY apps/admin/package.json ./apps/admin/
COPY packages/shared/package.json ./packages/shared/
RUN npm install --include=dev

COPY . .

# NEXT_PUBLIC_* are inlined at build time.
ARG NEXTAUTH_SECRET
ARG NEXTAUTH_URL
ARG GOOGLE_CLIENT_ID
ARG GOOGLE_CLIENT_SECRET
ARG NEXT_PUBLIC_RAYU_API_URL
ARG NEXT_PUBLIC_RAYU_GATEWAY_URL
ARG NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
ARG NEXT_PUBLIC_STUDIO_ENABLED=false
ARG NEXT_PUBLIC_STUDIO_LOG_LEVEL
ARG NEXT_PUBLIC_STUDIO_DISABLE_PERSISTENCE
ENV NEXTAUTH_SECRET=$NEXTAUTH_SECRET
ENV NEXTAUTH_URL=$NEXTAUTH_URL
ENV GOOGLE_CLIENT_ID=$GOOGLE_CLIENT_ID
ENV GOOGLE_CLIENT_SECRET=$GOOGLE_CLIENT_SECRET
ENV NEXT_PUBLIC_RAYU_API_URL=$NEXT_PUBLIC_RAYU_API_URL
ENV NEXT_PUBLIC_RAYU_GATEWAY_URL=$NEXT_PUBLIC_RAYU_GATEWAY_URL
ENV NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=$NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
ENV NEXT_PUBLIC_STUDIO_ENABLED=$NEXT_PUBLIC_STUDIO_ENABLED
ENV NEXT_PUBLIC_STUDIO_LOG_LEVEL=$NEXT_PUBLIC_STUDIO_LOG_LEVEL
ENV NEXT_PUBLIC_STUDIO_DISABLE_PERSISTENCE=$NEXT_PUBLIC_STUDIO_DISABLE_PERSISTENCE
ENV NEXT_TELEMETRY_DISABLED=1

RUN if [ "$NEXT_PUBLIC_STUDIO_ENABLED" != "true" ]; then \
      echo "Studio disabled — pruning apps/web/app/studio and apps/web/studio/"; \
      rm -rf apps/web/app/studio apps/web/studio; \
    fi

ENV NODE_ENV=production
ENV NODE_OPTIONS=--max-old-space-size=5120
RUN npm run build:web

# ---- Runner ----
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=builder /app/apps/web/.next/standalone ./
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static

EXPOSE 3000
ENV PORT=3000
CMD ["node", "apps/web/server.js"]
