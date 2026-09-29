# ---- Builder ----
FROM node:20-alpine AS builder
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
FROM node:20-alpine AS runner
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
CMD ["node", "server.js"]
