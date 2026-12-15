# ADR 0002: Infraestrutura local mínima e stack production-like

- **Status:** Accepted
- **Data:** 2026-12-11

## Contexto

O desenvolvimento precisa de um banco relacional real e de inicialização simples, sem transformar a máquina local em uma réplica custosa de produção. Ao mesmo tempo, filas, retries e concorrência não podem ser validados por uma abstração que esconda completamente o comportamento distribuído.

A solução precisa separar conveniência local de fidelidade operacional. Também deve deixar claro que, no estado atual `documentation-only`, não existem `Makefile`, `compose.yaml`, `compose.prod.yaml`, Dockerfiles ou serviços executáveis.

O modelo de dados está em [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), e a ordem de construção da infraestrutura será detalhada no [ROADMAP](../ROADMAP.md) e nas [tasks](../tasks/).

## Decisão

> **Clarificação posterior, sem substituição:** o [ADR 0005](0005-client-surfaces-and-experience.md) estende esta decisão ao incluir `apps/site` entre os processos no host e na stack production-like. PostgreSQL como único Docker local, os adapters de fila e os demais limites de infraestrutura permanecem inalterados.

### Desenvolvimento local

- PostgreSQL será o **único serviço Docker local**, definido no futuro `compose.yaml` com healthcheck e volume de desenvolvimento.
- API, site, web, admin e Expo rodarão no host.
- Filas e notificações ficarão atrás de portas, com adapter local `inline`.
- Redis não será instalado nem exigido no fluxo local.
- O adapter `inline` é apenas uma conveniência de desenvolvimento/smoke test. Ele **não testa retries reais, concorrência, backoff, leases, backpressure, ordenação ou recuperação após crash**.

### CI, staging e produção

- CI executará testes de integração com PostgreSQL e Redis/BullMQ reais e efêmeros.
- Staging e produção executarão Redis/BullMQ e workers reais, separados do entrypoint HTTP.
- A confiabilidade de notificações usará outbox transacional, idempotência, retries/backoff e delivery records, validada com a infraestrutura real.
- Nenhum ambiente não local poderá usar `inline` como substituto da integração BullMQ.

### Topologia production-like

O futuro `compose.prod.yaml` conterá PostgreSQL, Redis, API, worker, site, web e admin, com Dockerfiles em `docker/`, incluindo o `site.Dockerfile` planejado pelo ADR 0005. API e worker terão comandos e healthchecks próprios, ainda que compartilhem imagem base e módulos de domínio.

Expo/EAS fará build e distribuição de `apps/mobile`; mobile não será um serviço Docker long-running. A stack production-like não impede o uso de serviços gerenciados no provedor final.

### Automação futura

Todos os targets abaixo estão em estado `PLANNED` e não são atualmente executáveis:

- `make setup`, `make dev`, `make mobile`, `make dev-down`, `make logs`;
- `make db-seed`, `make db-reset`, com reset protegido por guard de desenvolvimento;
- `make prod`, `make prod-down`, `make prod-logs`, `make prod-ps`;
- `make help`, `make build`, `make lint`, `make typecheck`, `make test`, `make validate`.

`make dev` deverá validar o ambiente, executar `docker compose up -d postgres`, aguardar o healthcheck, aplicar migrations e somente então iniciar API, site, web e admin no host via Turborepo. Mobile será iniciado separadamente por `make mobile`.

`make prod` deverá executar build production-like de API/worker, site, web e admin, migration one-shot controlada e subida da stack com PostgreSQL, Redis, API, worker, site, web e admin, sem seed ou reset. A inclusão do site nessas sequências é a extensão registrada no ADR 0005. Deploy remoto e qualquer `make deploy` ficam adiados até a escolha do provedor.

A arquitetura detalhada e a matriz de ambientes estão em [ARCHITECTURE.md](../../ARCHITECTURE.md#6-infraestrutura-e-ambientes).

## Alternativas consideradas

### Toda a stack local em Docker, incluindo Redis e todos os frontends

Aumentaria a semelhança superficial com produção, mas elevaria consumo de recursos, complexidade de hot reload e fricção com emuladores Expo. Foi rejeitada para o fluxo local padrão.

### PostgreSQL instalado diretamente no host

Eliminaria o único container, mas dificultaria padronizar versão, dados, healthcheck e reset entre desenvolvedores e CI. PostgreSQL permanece em Docker local.

### Redis/BullMQ obrigatório também no desenvolvimento local

Melhoraria a fidelidade de filas em toda execução, mas contrariaria o objetivo de uma fundação local mínima. A fidelidade será obrigatória em CI, staging e produção, onde as propriedades distribuídas são efetivamente testadas.

### Adapter `inline` em todos os ambientes

Reduziria infraestrutura, porém não atenderia aos requisitos de escala, retries, recuperação e concorrência. É inaceitável fora do desenvolvimento local e de testes que não pretendam provar comportamento distribuído.

### Somente mocks de Redis em CI

Seriam mais rápidos, mas poderiam divergir de leases, retries e comportamento de consumers. CI precisa de integração real para as funcionalidades críticas de fila.

### Mobile como serviço Compose persistente

Não corresponde ao modelo de execução de um aplicativo React Native nem ao fluxo Expo/EAS. Mobile roda em dispositivo/emulador e é distribuído por canais próprios.

## Consequências

### Positivas

- Setup local pequeno, com apenas uma dependência Docker obrigatória.
- Hot reload e debugging no host para API, site, web e admin; fluxo Expo preservado.
- Portas de fila/notificação evitam espalhar condicionais de infraestrutura pelo domínio.
- CI e ambientes reais continuam responsáveis por provar o comportamento que `inline` abstrai.
- A stack production-like oferece uma referência reproduzível de integração sem determinar o provedor final.
- Migrations one-shot evitam corrida entre réplicas no startup.

### Negativas, riscos e custos

- Um desenvolvedor pode obter comportamento local diferente do BullMQ real; essa limitação precisa permanecer visível na documentação e nos testes.
- CI precisará orquestrar PostgreSQL e Redis reais, com tempo e recursos adicionais.
- Dois modos de adapter exigem testes de contrato para reduzir divergências.
- `compose.prod.yaml` não substituirá decisões de rede, secrets, backup, alta disponibilidade e deployment do provedor.
- Processos no host exigem toolchain local consistente e versões fixadas na fundação.
- Nenhuma automação está disponível até que as tasks criem os arquivos planejados.

### Impacto na implementação e na operação

As primeiras tasks de infraestrutura devem implementar somente os artefatos previstos e testar os guards de `db-reset`. Testes de filas devem incluir retries, backoff, idempotência, concorrência e recuperação com Redis/BullMQ real. Seeds não podem ser chamados por `make prod`.

Produção exige backups do PostgreSQL, observabilidade de filas e procedimento para dead letters. Redis não será tratado como fonte de verdade do domínio. A escolha futura de hospedagem deverá preservar esses limites ou registrar um novo ADR.

## Referências

- [ARCHITECTURE.md](../../ARCHITECTURE.md)
- [PRD.md](../../PRD.md)
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md)
- [ROADMAP.md](../ROADMAP.md)
- [Tasks](../tasks/)
- [ADR 0001: Estrutura do monorepo](0001-monorepo-structure.md)
- [ADR 0004: Autenticação](0004-authentication.md)
- [ADR 0005: Superfícies de cliente e qualidade da experiência](0005-client-surfaces-and-experience.md) — extensão com `apps/site`, sem alteração dos limites originais de infraestrutura.
