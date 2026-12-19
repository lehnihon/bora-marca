# Bora Marca — atalhos locais e quality gates. Rode `make help`.
SHELL := /usr/bin/env bash
.DEFAULT_GOAL := help

# O .env não é incluído aqui: em make, atribuições de arquivo vencem o ambiente e o guard
# veria APP_ENV=development mesmo com `APP_ENV=ci make db-reset`. scripts/with-env.sh carrega o
# .env só para variáveis ausentes do ambiente.
COMPOSE ?= docker compose
WITH_ENV := scripts/with-env.sh

.PHONY: help setup dev dev-down logs db-seed db-reset build lint typecheck test test-queue validate

help: ## Lista os targets disponíveis
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  \033[1m%-12s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

setup: ## Valida toolchain, cria .env a partir de .env.example e instala dependências
	@scripts/check-toolchain.sh
	@if [ ! -f .env ]; then cp .env.example .env && echo "Criado .env a partir de .env.example (valores sintéticos)."; fi
	pnpm install --frozen-lockfile

dev: ## Sobe o PostgreSQL local, aguarda o healthcheck, aplica migrations e inicia os apps no host
	@test -f .env || { echo "ERRO: .env ausente. Rode 'make setup'." >&2; exit 1; }
	@scripts/check-toolchain.sh
	$(COMPOSE) up -d postgres
	@scripts/wait-for-postgres.sh 60
	@$(WITH_ENV) scripts/db-migrate.sh
	pnpm exec turbo run dev

dev-down: ## Encerra o PostgreSQL local sem apagar o volume de dados
	$(COMPOSE) down

logs: ## Mostra os logs da infraestrutura local
	$(COMPOSE) logs -f --tail=100

db-seed: ## Carrega dados de desenvolvimento (somente APP_ENV=development)
	@$(WITH_ENV) scripts/guard-dev-only.sh db-seed
	@ENV_FILE="$(CURDIR)/.env" $(WITH_ENV) pnpm --silent --filter @bora-marca/api run db:seed

db-reset: ## Apaga e recria o banco local (somente APP_ENV=development, exige confirmação)
	@COMPOSE_BIN="$(COMPOSE)" $(WITH_ENV) scripts/db-reset.sh

build: ## Build dos workspaces via Turborepo
	pnpm run build

lint: ## Lint dos workspaces e dos scripts da raiz
	pnpm run lint

typecheck: ## TypeScript strict em todos os workspaces
	pnpm run typecheck

test: ## Testes dos workspaces e dos scripts da raiz (a API exige o PostgreSQL de `make dev`)
	@$(WITH_ENV) pnpm run test

test-queue: ## Testes da fila com Redis real e descartável (exige Docker e o PostgreSQL local)
	@scripts/test-queue.sh

validate: ## Quality gates: build, lint, typecheck, test, schema, boundaries e segredos (exige PostgreSQL)
	pnpm run build
	pnpm run lint
	pnpm run typecheck
	@$(WITH_ENV) pnpm run test
	pnpm run check:schema
	pnpm run check:boundaries
	pnpm run check:secrets

PROD_ENV_FILE ?= .env.prod
PROD = PROD_ENV_FILE=$(PROD_ENV_FILE) docker compose -f compose.prod.yaml --env-file $(PROD_ENV_FILE)

.PHONY: prod prod-down prod-logs prod-ps prod-env

prod-env:
	@test -f "$(PROD_ENV_FILE)" || { echo "ERRO: falta $(PROD_ENV_FILE). Copie docker/prod.env.example e ajuste os valores."; exit 1; }

prod: prod-env ## Build, migration única e stack production-like (sem seed nem reset)
	$(PROD) build
	$(PROD) up -d --wait

prod-down: prod-env ## Para a stack production-like, preservando os volumes
	$(PROD) down

prod-logs: prod-env ## Acompanha os logs da stack production-like
	$(PROD) logs -f --tail=200

prod-ps: prod-env ## Mostra o estado dos serviços production-like
	$(PROD) ps
