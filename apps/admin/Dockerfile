# Monorepo-aware Dockerfile for apps/admin (admin.rayucode.com).
# Build context must be the repo ROOT so Turborepo can resolve packages/shared.
#
#   docker build -f apps/admin/Dockerfile \
#     --build-arg NEXTAUTH_SECRET=... \
#     ... \
#     -t rayu-admin .
#
# In Coolify: set "Base Directory" to / (repo root) and "Dockerfile" to apps/admin/Dockerfile.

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

ARG NEXTAUTH_SECRET
ARG NEXTAUTH_URL
ARG GOOGLE_CLIENT_ID
ARG GOOGLE_CLIENT_SECRET
ARG NEXT_PUBLIC_RAYU_API_URL
ENV NEXTAUTH_SECRET=$NEXTAUTH_SECRET
ENV NEXTAUTH_URL=$NEXTAUTH_URL
ENV GOOGLE_CLIENT_ID=$GOOGLE_CLIENT_ID
ENV GOOGLE_CLIENT_SECRET=$GOOGLE_CLIENT_SECRET
ENV NEXT_PUBLIC_RAYU_API_URL=$NEXT_PUBLIC_RAYU_API_URL
ENV NEXT_TELEMETRY_DISABLED=1

ENV NODE_ENV=production
ENV NODE_OPTIONS=--max-old-space-size=3072
RUN npm run build:admin

# ---- Runner ----
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=builder /app/apps/admin/.next/standalone ./
COPY --from=builder /app/apps/admin/.next/static ./apps/admin/.next/static

EXPOSE 3000
ENV PORT=3000
CMD ["node", "apps/admin/server.js"]
