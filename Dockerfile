FROM oven/bun:1-alpine AS deps
WORKDIR /app
RUN apk add --no-cache python3 make g++ nodejs npm
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
RUN npm rebuild better-sqlite3

FROM oven/bun:1-alpine AS builder
WORKDIR /app
RUN apk add --no-cache nodejs npm
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG IMMICH_URL
ARG IMMICH_ALBUM_ID
ENV IMMICH_URL=$IMMICH_URL
ENV IMMICH_ALBUM_ID=$IMMICH_ALBUM_ID

RUN --mount=type=secret,id=immich_api_key \
    --mount=type=secret,id=admin_password_hash \
    cp .build-db.sqlite /tmp/build.db \
 && export IMMICH_API_KEY="$(cat /run/secrets/immich_api_key)" \
 && export ADMIN_PASSWORD_HASH="$(cat /run/secrets/admin_password_hash)" \
 && DATABASE_PATH=/tmp/build.db node scripts/migrate.ts \
 && DATABASE_PATH=/tmp/build.db npm run build

FROM oven/bun:1-alpine AS runner
WORKDIR /app
RUN apk add --no-cache nodejs

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
ENV DATABASE_PATH=/app/data/rate-my-shots.db

COPY --from=builder --chown=bun:bun /app/.next/standalone ./
COPY --from=builder --chown=bun:bun /app/.next/static ./.next/static
COPY --from=builder --chown=bun:bun /app/public ./public

COPY --from=builder --chown=bun:bun /app/drizzle ./drizzle
COPY --from=builder --chown=bun:bun /app/scripts ./scripts
COPY --from=builder --chown=bun:bun /app/src/db/slugify.ts ./src/db/slugify.ts
COPY --from=builder --chown=bun:bun /app/node_modules/drizzle-orm ./node_modules/drizzle-orm

RUN mkdir -p /app/data && chown bun:bun /app/data

USER bun

EXPOSE 3000

CMD sh -c "node scripts/migrate.ts && node server.js"
