# ─────────────────────────────────────────────────────────────
# Stage 1: deps — install ALL deps (including dev) for build
# ─────────────────────────────────────────────────────────────
FROM node:20-alpine AS deps

RUN apk add --no-cache libc6-compat

WORKDIR /app

COPY package.json package-lock.json* ./

# Install all deps (dev needed for TypeScript compilation)
RUN npm ci --frozen-lockfile

# ─────────────────────────────────────────────────────────────
# Stage 2: builder — compile Next.js
# ─────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ─────────────────────────────────────────────────────────────
# Stage 3: prod-deps — install ONLY production dependencies
# ─────────────────────────────────────────────────────────────
FROM node:20-alpine AS prod-deps

WORKDIR /app

COPY package.json package-lock.json* ./

RUN npm ci --frozen-lockfile --omit=dev

# ─────────────────────────────────────────────────────────────
# Stage 4: runner — minimal production image
# ─────────────────────────────────────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Non-root user for security
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 nextjs

# Copy production deps
COPY --from=prod-deps /app/node_modules ./node_modules

# Copy built app
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.ts ./next.config.ts

RUN chown -R nextjs:nodejs /app/.next

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["npm", "run", "start"]
