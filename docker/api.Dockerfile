# API, worker e runner de migrations (mesma imagem, comandos diferentes).
FROM node:24-bookworm-slim AS build
RUN npm install --global pnpm@12.29.0
WORKDIR /app
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm-store \
  pnpm install --frozen-lockfile --store-dir /pnpm-store --filter @bora-marca/api... \
  && pnpm --filter @bora-marca/api... run build \
  # A imagem final leva só dependências de execução.
  && rm -rf node_modules apps/*/node_modules packages/*/node_modules \
  && CI=true pnpm install --prod --frozen-lockfile --store-dir /pnpm-store --filter @bora-marca/api...

FROM node:24-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app /app
# Volumes nomeados herdam o dono destas pastas.
RUN mkdir -p /data/storage /data/mailbox && chown -R node:node /data
USER node
WORKDIR /app/apps/api
CMD ["node", "dist/main.js"]
