# Site institucional static-first: as URLs públicas entram no build.
FROM node:24-bookworm-slim AS build
RUN npm install --global pnpm@12.29.0
ARG APP_ENV
ARG SITE_URL
ARG WEB_APP_URL
ENV APP_ENV=$APP_ENV SITE_URL=$SITE_URL WEB_APP_URL=$WEB_APP_URL \
  NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm-store \
  pnpm install --frozen-lockfile --store-dir /pnpm-store --filter @bora-marca/site... \
  && pnpm --filter @bora-marca/site... run build

FROM node:24-bookworm-slim
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
WORKDIR /app
# A saída standalone repete a árvore do monorepo e não leva os estáticos.
COPY --from=build --chown=node:node /app/apps/site/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/site/.next/static ./apps/site/.next/static
USER node
CMD ["node", "apps/site/server.js"]
