# ---- Builder ----
#
# The Node version is pinned to the exact patch release that carries the Brotli
# decoder fix for CVE-2026-111497 (out-of-bounds write, High). The fix landed in
# 22.23.4; earlier 22.x releases and the whole end-of-life 20.x line do NOT
# contain it and never will, so a floating tag or a 20.x base cannot be patched
# in place. This image matches the backend's base image so both services run
# the same Node patch release and Alpine variant.
FROM node:22.23.4-alpine3.23 AS builder
WORKDIR /app

ENV NODE_ENV=development

COPY package.json package-lock.json* ./
RUN npm install --include=dev

COPY . .

ARG NEXT_PUBLIC_RAYU_API_URL
ARG NEXT_PUBLIC_RAYU_GATEWAY_URL
ARG NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION

# Auth credentials are runtime-only. Never pass them through build ARG/ENV:
# build history and cache can retain their values.
ENV NEXT_PUBLIC_RAYU_API_URL=$NEXT_PUBLIC_RAYU_API_URL
ENV NEXT_PUBLIC_RAYU_GATEWAY_URL=$NEXT_PUBLIC_RAYU_GATEWAY_URL
ENV NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=$NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
ENV NEXT_TELEMETRY_DISABLED=1

ENV NODE_ENV=production
ENV NODE_OPTIONS=--max-old-space-size=5120
RUN npm run build

# ---- Runner ----
#
# Same pinned Node patch release as the builder — see the note at the builder
# stage for why the version is exact rather than a floating tag.
FROM node:22.23.4-alpine3.23 AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Provide NEXTAUTH_SECRET, NEXTAUTH_URL, GOOGLE_CLIENT_ID and
# GOOGLE_CLIENT_SECRET through the deployment's runtime secret manager.

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
ENV PORT=3000
# Next's standalone server binds to `process.env.HOSTNAME || '0.0.0.0'`, and Docker
# always sets HOSTNAME to the container id. In a normal container that name
# resolves through /etc/hosts, so it usually works — but it is unnecessary
# indirection: if the name does not resolve (custom networks, overridden
# hostname, some orchestrators) the server fails to start. Next's own standalone
# docs recommend pinning it. This is hardening, not a confirmed fix for any
# observed outage.
ENV HOSTNAME=0.0.0.0
CMD ["node", "server.js"]
