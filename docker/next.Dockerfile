# apps/web e apps/admin. O proxy para a API é fixado no build (`API_INTERNAL_URL`).
FROM node:24-bookworm-slim AS build
RUN npm install --global pnpm@12.29.0
ARG APP
ARG APP_ENV
ARG API_INTERNAL_URL
ARG WEB_PUBLIC_URL
ENV APP_ENV=$APP_ENV API_INTERNAL_URL=$API_INTERNAL_URL WEB_PUBLIC_URL=$WEB_PUBLIC_URL \
  NEXT_OUTPUT=standalone NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm-store \
  pnpm install --frozen-lockfile --store-dir /pnpm-store --filter @bora-marca/$APP... \
  && pnpm --filter @bora-marca/$APP... run build \
  && mkdir -p apps/$APP/public

FROM node:24-bookworm-slim
ARG APP
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
WORKDIR /app
# A saída standalone repete a árvore do monorepo e não leva os estáticos.
COPY --from=build --chown=node:node /app/apps/$APP/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/$APP/.next/static ./apps/$APP/.next/static
COPY --from=build --chown=node:node /app/apps/$APP/public ./apps/$APP/public
USER node
ENV APP=$APP
CMD ["sh", "-c", "exec node apps/$APP/server.js"]
