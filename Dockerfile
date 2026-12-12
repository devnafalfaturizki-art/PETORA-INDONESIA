FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-alpine AS builder
WORKDIR /app
ARG DATABASE_URL=postgresql://petora:build@127.0.0.1:5432/petora
ARG APP_ORIGIN=http://localhost:3000
ARG SESSION_SECRET=build-only-secret-at-least-32-characters
ENV DATABASE_URL=$DATABASE_URL
ENV APP_ORIGIN=$APP_ORIGIN
ENV SESSION_SECRET=$SESSION_SECRET
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate && npm run build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 petora \
  && adduser --system --uid 1001 --ingroup petora petora

COPY --from=builder --chown=petora:petora /app/.next/standalone ./
COPY --from=builder --chown=petora:petora /app/.next/static ./.next/static
COPY --from=builder --chown=petora:petora /app/public ./public
COPY --from=builder --chown=petora:petora /app/prisma ./prisma
COPY --from=builder --chown=petora:petora /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder --chown=petora:petora /app/node_modules ./node_modules
COPY --from=builder --chown=petora:petora /app/package.json ./package.json
COPY --from=builder --chown=petora:petora /app/scripts/docker-entrypoint.sh ./scripts/docker-entrypoint.sh

RUN mkdir -p /app/uploads \
  && chown -R petora:petora /app/uploads \
  && chmod +x /app/scripts/docker-entrypoint.sh

USER petora
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

ENTRYPOINT ["/app/scripts/docker-entrypoint.sh"]
CMD ["node", "server.js"]
