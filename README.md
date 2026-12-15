# Bora Marca

Marketplace hiperlocal para descoberta de negócios, agendamento de serviços, solicitação de orçamentos e encomenda de produtos. O piloto será em **Socorro-SP**, com modelo preparado para operar em múltiplas cidades.

> **Estado atual:** documentação e fundação do monorepo (`TASK-002` concluída). Não existem aplicações, banco físico em uso, API ou integrações; só a base de workspaces, os quality gates e a automação local descritos na seção 7.

## 1. Documentação

| Documento | Responsabilidade |
|---|---|
| [PRD.md](PRD.md) | Visão, personas, jornadas, requisitos, regras de negócio e critérios de aceite do produto. |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Stack, monorepo, módulos, clientes, ambientes, segurança, testes e automação planejada. |
| [docs/BRAND.md](docs/BRAND.md) | Identidade verbal e visual, cores, tipografia, voz e regras de uso da marca. |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Tokens, componentes, blueprints por superfície, acessibilidade e QA visual planejados. |
| [docs/brand/README.md](docs/brand/README.md) | Índice dos masters SVG de logo, incorporação e requisitos para exports de produção. |
| [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | Modelo conceitual/lógico, entidades, relacionamentos, invariantes, índices e retenção. |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Fases, dependências, prioridades e estado da evolução. |
| [docs/tasks/README.md](docs/tasks/README.md) | Índice operacional das tarefas e instruções para atualização. |
| [docs/adr/README.md](docs/adr/README.md) | Decisões arquiteturais e histórico de substituições. |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Mudanças significativas de documentação, produto e engenharia. |
| [AGENTS.md](AGENTS.md) | Regras obrigatórias para agentes que trabalharem no repositório. |

A fonte para comportamento é o PRD; a fonte para desenho técnico é a arquitetura; o schema define o modelo de dados planejado. Divergências devem ser corrigidas de forma controlada, não contornadas silenciosamente.

## 2. Princípios do produto

- Catálogo híbrido e opcional: serviços agendados, serviços sob orçamento/demanda e produtos/encomendas; profissional sem itens pode atender por orçamento e WhatsApp.
- Preço de referência flexível: fixo, a partir de, faixa ou sob consulta; valor não representa pagamento processado nem bloqueia agendamento.
- Carrinho de fornecedor único com WhatsApp como finalização principal; pedido interno é opcional quando todos os itens têm total calculável.
- Orçamento direto ou aberto por categoria: todos os profissionais elegíveis recebem a oportunidade; `professional_plus` ativo tem apenas 6h de antecedência; dados completos e contato só são liberados após o aceite.
- Página pública e link compartilhável somente para `professional_plus` ativo; visitante também vê página mínima de perfil reivindicável (`unclaimed`), enquanto cliente logado vê perfis gratuitos aprovados. Busca usa pesos orgânicos explicáveis e `professional_plus` multiplica o score por `1,25` após filtros, sem garantir topo. Gamificação é selo/desempate, não ranking pago.
- Agendamento online público nasce `confirmed`, sem fila de aprovação; limites de 1 reserva ativa por profissional/negócio e 3 futuras por cliente usam `ends_at > now()`. Passado sem baixa não bloqueia nem vira conclusão automática.
- Créditos de ação unificados: saldo único por usuário com teto 5, 1 crédito inicial permanente + 1 permanente por nível 2–4 no `free`, e recarga única de +3 por mês-calendário UTC enquanto houver plano pago ativo (`customer_pro` ou `professional_plus`, sem somar planos). Cada cotação ou promoção publicada consome 1 crédito, com consumo atômico/idempotente, contador/barra único `X/5`, sem expiração individual, sem efeito em ranking e sem reembolso padrão após envio/publicação.
- Promoções profissionais: publicações de serviço ativo, produto ativo ou oferta customizada na home pública de clientes, com 7 dias padrão/até 30, até 5 ativas por perfil, sem aprovação prévia, sem push, com igual tratamento para perfis pagos e gratuitos e sem patrocínio/boost pago; card público de perfil gratuito não libera perfil completo/catálogo/contato sem login.
- Mídia central no DigitalOcean Spaces privado com upload direto, Sharp/WebP, variantes, remoção de EXIF/GPS e CDN público restrito a derivados Pro; uma única logo/foto por negócio, sem avatar de usuário ou foto em review.
- Localização por CEP/endereço, GPS consentido ou pin manual, com centroides de bairro, precisão/fonte/visibilidade e distância via Haversine sem API paga obrigatória; endereço/coordenada exatos nunca são públicos.
- Uso essencial gratuito, sem comissão sobre transações.
- Pagamento direto entre cliente e fornecedor, sem gateway, split ou custódia no `MVP`.
- Coordenação externa por atalhos `wa.me`, sem chat interno complexo no `MVP`.
- Perfis públicos reivindicáveis, com procedência, verificação e controles LGPD.
- Notificações transacionais por push e e-mail.
- Avaliações somente após contratações concluídas.
- Gamificação idempotente e planos opcionais: `free` começa com 1 crédito permanente de ação e ganha +1 por nível 2–4; qualquer plano pago ativo adiciona uma recarga única de +3/mês (teto 5); `customer_pro` tem selo “Cliente Pro” apenas no perfil do cliente. Não há cupons, benefícios de parceiros ou acesso antecipado a vagas.
- Localização de deslocamento somente em sessões consentidas e temporárias; GPS de busca é efêmero e consentido.
- **Nenhuma publicidade em qualquer área, plano ou formato.**

## 3. Stack-alvo

| Camada | Tecnologia |
|---|---|
| Workspace | pnpm workspaces + Turborepo |
| API | NestJS 12, ESM, TypeScript `strict`, Zod e Swagger |
| Persistência | PostgreSQL + Drizzle ORM |
| Mídia | DigitalOcean Spaces privado + CDN público restrito a Pro, Sharp e WebP |
| Identidade | Better Auth + Drizzle adapter |
| Site, web e admin | Next.js 16, App Router, Tailwind CSS v4, shadcn/ui com Base UI |
| Mobile | React Native + Expo |
| Formulários | `@lehnihon/bit-form` + Zod |
| Filas reais | Redis + BullMQ em CI, staging e produção |
| Fila local | Adapter `inline`, sem Redis local |
| Automação | `Makefile` + Docker Compose, planejados |

O repositório oficial do Bit Form é <https://gitlab.com/kenji.ccp-group/bit-form>. As versões base da toolchain serão fixadas na fundação do monorepo; a versão do Bit Form será fixada em `TASK-004`, durante a implementação dos clientes e formulários.

## 4. Estrutura futura

```text
apps/
├── api/          # NestJS HTTP e worker com entrypoints separados
├── site/         # Site público institucional independente em Next.js
├── web/          # Versão web responsiva das jornadas centrais mobile
├── admin/        # Backoffice separado e restrito
└── mobile/       # Expo/React Native

packages/
├── brand/        # Somente tokens de marca e assets estáticos de logo
├── contracts/    # Schemas Zod, DTOs e tipos compartilhados
└── config/       # Tooling compartilhado
```

A arquitetura prevê **quatro superfícies voltadas a usuários**, além da API e do worker:

- `apps/site`: site público institucional e de divulgação, independente de web/admin, com conteúdo static-first, SEO e cache próprios;
- `apps/web`: versão web responsiva das jornadas centrais de `apps/mobile`, com paridade funcional, mesma API e contratos, sem exigir interfaces pixel a pixel;
- `apps/mobile`: jornadas centrais nativas em Expo, com as exceções de plataforma explicitadas no PRD;
- `apps/admin`: backoffice separado e restrito, sem compartilhar a superfície pública ou as jornadas de consumo.

`packages/brand` compartilhará apenas tokens e assets estáticos de marca; não conterá componentes nem formará um pacote UI universal.

Nos aplicativos Next.js (`site`, `web` e `admin`):

- `app/` conterá somente rotas e arquivos do App Router;
- `screens/` conterá as telas completas importadas pelas rotas;
- `components/`, `hooks/` e `lib/` terão responsabilidades separadas;
- formulários utilizarão Bit Form onde aplicável, sem eliminar a validação independente da API.

Essa estrutura é uma meta arquitetural, não um inventário do estado atual.

## 5. Marca e experiência

[docs/BRAND.md](docs/BRAND.md), [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) e o [índice de assets](docs/brand/README.md) são referências obrigatórias para qualquer trabalho visual. Os masters vetoriais disponíveis são a [assinatura completa com símbolo e tagline](docs/brand/logo.svg), o [símbolo](docs/brand/logo-mark.svg) e a [assinatura monocromática](docs/brand/logo-monochrome.svg); seus usos, contrastes e exports futuros seguem o guia completo.

- Use os tokens e assets oficiais, preservando a identidade local, quente e precisa do Bora Marca em todas as superfícies.
- Modernidade deve nascer de tipografia, hierarquia, ritmo, composição e conteúdo específico. Não use gradientes roxos, glow, glassmorphism, sparkles, bento grids genéricos, cards aninhados, emoji como ícone funcional ou provas sociais fabricadas.
- Escreva conteúdo real em PT-BR, sem métricas, avaliações, depoimentos, parceiros ou disponibilidade inventados. Adapte o layout a cada superfície; paridade web/mobile é funcional, não cópia visual.
- Atenda WCAG 2.2 AA e reduced motion, e registre QA visual nas larguras representativas definidas pelo design system, incluindo zoom, conteúdo longo e estados de loading, vazio, erro e sucesso.

## 6. Ambientes planejados

| Ambiente | Banco e filas | Aplicações |
|---|---|---|
| Local | Somente PostgreSQL no Docker; notificações `inline`; storage local/double | API, site, web, admin e Expo no host |
| CI | PostgreSQL e Redis reais para testes de integração; adapter/Spaces isolado quando aplicável | Pipeline |
| Staging/produção | PostgreSQL, Redis, workers e DigitalOcean Spaces/CDN conforme deployment | API, worker, site, web e admin em containers |
| Mobile | Não se aplica | Expo/EAS e builds nativos |

O adapter `inline` não comprova retries, concorrência ou recuperação distribuída. Essas propriedades deverão ser validadas com Redis/BullMQ reais.

## 7. Automação

Requisitos: Node.js 24 (`.nvmrc`), pnpm 12.29.0 (`corepack enable` ativa a versão de `package.json#packageManager`) e, para o banco local, Docker.

**Disponíveis e executados com sucesso** (Node 24.24.0 via `.nvmrc`, pnpm 12.29.0 via `corepack enable`, Docker Desktop no macOS):

```bash
make help        # lista os targets
make setup       # valida toolchain, cria .env a partir de .env.example, pnpm install --frozen-lockfile
make dev         # sobe o PostgreSQL, aguarda o healthcheck, roda migrations e turbo run dev
make logs        # logs do PostgreSQL local (Ctrl+C para sair)
make dev-down    # encerra o PostgreSQL local; o volume de dados é preservado
make build
make lint
make typecheck
make test
make validate    # build, lint, typecheck, test, schema de auth/migrations, fronteiras e segredos
make db-reset    # apaga e recria o banco local; exige APP_ENV=development, host local e confirmação
make db-seed     # usuários sintéticos de desenvolvimento; exige APP_ENV=development e banco local
```

API (`apps/api`), também executados com sucesso:

```bash
pnpm --filter @bora-marca/api db:migrate     # aplica migrations pendentes em DATABASE_URL (advisory lock)
pnpm --filter @bora-marca/api auth:check     # schema do Better Auth idêntico ao gerador oficial
pnpm --filter @bora-marca/api db:check       # schema Drizzle sem mudança pendente de migration
pnpm --filter @bora-marca/api auth:generate  # regenera o schema de auth após upgrade/plugin; revise o diff
```

Com `make dev`, a API responde em `http://localhost:3000`: negócio em `/api/v1`, autenticação em `/api/auth/*` e Swagger em `/api/docs` (só ligado por padrão em development). E-mails de verificação e de reset ficam em `.dev-mailbox/` (`MAIL_TRANSPORT=file`), nunca são enviados.

Limitações atuais do ambiente local:

- Só a API tem script `dev` por enquanto; site, web e admin chegam com a `TASK-004`.
- `make test` e `make validate` exigem o PostgreSQL de `make dev`: os testes da API criam e apagam um banco descartável (`TEST_DATABASE_URL`, ou `DATABASE_URL` como base).
- Variáveis do ambiente têm precedência sobre o `.env` (`scripts/with-env.sh`): `APP_ENV=ci make db-reset` é recusado mesmo com `APP_ENV=development` no `.env`.
- Sem terminal interativo, `make db-reset` exige `CONFIRM_DB_NAME=<POSTGRES_DB>`.
- O PostgreSQL publica a porta só em `127.0.0.1`; se a `5432` estiver ocupada, ajuste `POSTGRES_PORT` no `.env`.

**CI** (`.github/workflows/ci.yml`): executado com sucesso no GitHub Actions para o commit inicial. As mudanças da `TASK-003` (PostgreSQL de serviço no job de validação e checagem de schema) foram simuladas em container Linux limpo e ainda não rodaram num runner real.

**Planejados e ainda não executáveis:** `make mobile`, `make prod`, `make prod-down`, `make prod-logs`, `make prod-ps`. `make prod` deverá executar build de API/worker, site, web e admin, migration controlada e subida da stack production-like com PostgreSQL, Redis, API, worker, site, web e admin, sem seed ou reset automático. O Expo será iniciado separadamente por `make mobile`.

Deploy remoto e um eventual `make deploy` somente serão definidos após a escolha do provedor e da estratégia de release.

## 8. Fluxo de trabalho

1. Ler [AGENTS.md](AGENTS.md).
2. Consultar os documentos centrais e os ADRs relacionados.
3. Localizar a tarefa no [índice](docs/tasks/README.md) e verificar a Definition of Ready.
4. Executar os passos registrando evidências no `progress log`.
5. Atualizar task, índice e roadmap na mesma alteração de status.
6. Atualizar PRD, arquitetura, schema ou ADRs quando o escopo correspondente mudar.
7. Executar as validações aplicáveis antes de marcar `done`.
8. Registrar somente mudanças significativas no changelog.

A fundação documental, de experiência, o redesign da marca, o desenho do pedido aberto, a política de catálogo/carrinho e o planejamento de mídia/perfil público/booking/geodados estão concluídos em [TASK-001](docs/tasks/TASK-001-documentation-foundation.md), [TASK-015](docs/tasks/TASK-015-experience-and-brand-foundation.md), [TASK-016](docs/tasks/TASK-016-stacked-logo-redesign.md), [TASK-019](docs/tasks/TASK-019-open-quote-request-planning.md), [TASK-020](docs/tasks/TASK-020-optional-catalog-and-whatsapp-commerce-planning.md) e [TASK-025](docs/tasks/TASK-025-media-profile-booking-geography-planning.md). A fundação do monorepo, [TASK-002](docs/tasks/TASK-002-monorepo-foundation.md), está concluída com CI verde; a próxima é [TASK-003 — Database, API and auth foundation](docs/tasks/TASK-003-database-api-auth-foundation.md), `ready`.

## 9. Convenções

- Documentação e textos de interface em PT-BR.
- Código, comentários técnicos, identificadores, rotas, objetos de banco, enums, comandos e nomes técnicos em inglês.
- Datas instantâneas em UTC; timezone de negócio explícito.
- Dinheiro em minor units, nunca ponto flutuante.
- Telefones em E.164.
- Tasks mantêm caminhos estáveis; o status muda sem mover arquivos.
- Funcionalidades planejadas nunca devem ser descritas como implementadas sem evidência.
