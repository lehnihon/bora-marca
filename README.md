# Bora Marca

Marketplace hiperlocal para descoberta de negócios, agendamento de serviços, solicitação de orçamentos e encomenda de produtos. O piloto será em **Socorro-SP**, com modelo preparado para operar em múltiplas cidades.

> **Estado atual:** fundação do monorepo e da API concluídas (`TASK-002`, `TASK-003`); `TASK-004` em andamento, com `packages/brand`, o site institucional `apps/site` o shell de `apps/web` (contas, cliente HTTP e kit de formulários), o backoffice `apps/admin` e a fundação de `apps/mobile` (Expo, sessão em SecureStore) entregues. Catálogo e busca, reivindicação de perfil, avisos e agendamento (`TASK-005` a `TASK-008`) estão parcialmente implementados em API e web, sem ambiente publicado; os critérios abertos de cada task mostram o que falta.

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
make test-queue  # fila BullMQ contra um Redis real e descartável (Docker), fora do validate
make db-reset    # apaga e recria o banco local; exige APP_ENV=development, host local e confirmação
make db-seed     # usuários sintéticos de desenvolvimento; exige APP_ENV=development e banco local
make prod        # build e stack production-like (usa .env.prod; ver docker/prod.env.example)
make prod-ps     # estado dos serviços da stack
make prod-logs   # logs da stack (Ctrl+C para sair)
make prod-down   # para a stack; os volumes são preservados
```

API (`apps/api`), também executados com sucesso:

```bash
pnpm --filter @bora-marca/api db:migrate     # aplica migrations pendentes em DATABASE_URL (advisory lock)
pnpm --filter @bora-marca/api auth:check     # schema do Better Auth idêntico ao gerador oficial
pnpm --filter @bora-marca/api db:check       # schema Drizzle sem mudança pendente de migration
pnpm --filter @bora-marca/api auth:generate  # regenera o schema de auth após upgrade/plugin; revise o diff
```

Com `make dev`, a API responde em `http://localhost:3000`: negócio em `/api/v1`, autenticação em `/api/auth/*` e Swagger em `/api/docs` (só ligado por padrão em development). E-mails de verificação e de reset ficam em `.dev-mailbox/` (`MAIL_TRANSPORT=file`), nunca são enviados. O envio real usa a Brevo, e o código por WhatsApp a Cloud API da Meta; as variáveis estão em `.env.example`. A cobrança dos planos usa a AbacatePay (`BILLING_PROVIDER=abacatepay`, `ABACATEPAY_API_KEY`, `ABACATEPAY_WEBHOOK_SECRET`; o padrão local é `memory`, que não cobra nada). O webhook é `POST /api/webhooks/abacatepay`, precisa de URL pública HTTPS cadastrada na AbacatePay com o mesmo segredo e ainda não foi exercitado com a conta real.

Mídia (`TASK-021` em andamento): no ambiente local, `STORAGE_DRIVER=local` grava os objetos em `.dev-storage/` (configurável com `STORAGE_LOCAL_DIR`, fora do Git). A própria API serve as URLs assinadas em `/local-storage/*`, no papel do storage externo. O driver local também vale em staging/production ([ADR 0022](docs/adr/0022-local-disk-media-storage-first.md)), desde que `STORAGE_LOCAL_DIR` seja um caminho absoluto em volume persistente, incluído no backup. O adapter DigitalOcean Spaces (`STORAGE_DRIVER=spaces` com `SPACES_ENDPOINT_HOST`, `SPACES_REGION`, `SPACES_BUCKET`, `SPACES_ACCESS_KEY_ID` e `SPACES_SECRET_ACCESS_KEY`) está implementado e testado por assinatura, mas adiado: ainda sem um Space real. `MEDIA_CDN_BASE_URL` (opcional) faz perfis profissionais receberem a URL de CDN das imagens públicas. As rotas `POST /api/v1/media/uploads`, `POST /api/v1/media/{mediaId}/complete` e `GET /api/v1/media/{mediaId}` já existem, mas cada finalidade só abre quando a task dona do contexto (negócio, solicitação, claim) registrar seu resolvedor; até lá respondem `422` com o erro de campo `purpose_unavailable`.

Site institucional (`apps/site`, `TASK-004` em andamento) e pacote de marca (`packages/brand`), executados com sucesso:

```bash
pnpm --filter @bora-marca/site build    # next build; todas as rotas pré-renderizadas como estáticas
pnpm --filter @bora-marca/site test     # testes sobre a saída do build (static-first, SEO, segurança)
pnpm --filter @bora-marca/site start    # serve o build em http://localhost:3001
pnpm --filter @bora-marca/brand test    # tokens, contraste, theme.css e assets de logo
```

Web app (`apps/web`, `TASK-004` em andamento), executados com sucesso:

```bash
pnpm --filter @bora-marca/web build      # next build; contas em /sign-in, /sign-up e /account
pnpm --filter @bora-marca/web test       # cliente HTTP, mapper 422, máscaras → DTO, kit com axe; bundle e cabeçalhos do build
pnpm --filter @bora-marca/web start      # serve o build em http://localhost:3002
```

Backoffice (`apps/admin`, `TASK-004` em andamento), executados com sucesso:

```bash
pnpm --filter @bora-marca/admin build    # next build; /, /access e /sign-in com guard server-side
pnpm --filter @bora-marca/admin test     # papéis, guards, tela de acessos com axe, kit, cliente HTTP; bundle e cabeçalhos
pnpm --filter @bora-marca/admin start    # serve o build em http://localhost:3003
```

O web app e o admin encaminham `/api/auth/*` e `/api/v1/*` para `API_INTERNAL_URL` (padrão `http://localhost:3000` só em `APP_ENV=development`/`ci`/`test`; obrigatória nos demais). `WEB_PUBLIC_URL` (origem pública do web app, obrigatória fora de development/ci) monta o sitemap e os dados estruturados das páginas públicas de perfil Pro. Sem a API no ar, as telas mostram o estado de indisponibilidade. O admin não tem cadastro. Em desenvolvimento, `make db-seed` cria contas com papéis administrativos, e os demais papéis são concedidos em `/access`. O procedimento para o primeiro `admin` de staging/produção ainda não está definido.

`SITE_URL` e `WEB_APP_URL` (e, opcionalmente, `APP_STORE_URL`/`PLAY_STORE_URL`) são lidas no build do site; fora de `APP_ENV=development`/`ci` são obrigatórias e https.

Limitações atuais do ambiente local:

- Site (3001), web (3002) e admin (3003) têm script `dev`, ainda não exercitados via `make dev`. Ainda não foram exercitados contra a API local o fluxo de cadastro → verificação → login do web app nem o shell e a gestão de papéis do admin. O app Expo (`apps/mobile`) passa por typecheck, lint, testes Jest e `expo export` para iOS/Android. No emulador Android, uma build de desenvolvimento (`expo prebuild --platform android` e `./gradlew app:assembleDebug` em `apps/mobile/android`) rodou contra a API e o Metro do `make dev`: cadastro, link de verificação, login, edição da conta, logout e sessão expirada. No iOS, a build ainda não compila com o Xcode 26.3 (Swift 6.2.4) por causa do `expo-modules-jsi`; `make mobile` continua não exercitado. O login no app exige `boramarca://` em `TRUSTED_ORIGINS` (já no `.env.example`) e uma build de desenvolvimento com o scheme `boramarca`; o Expo Go usa outro scheme (`exp://`) e não é suportado para autenticação. `EXPO_PUBLIC_API_URL` aponta para a API (padrão `http://localhost:3000` só em desenvolvimento; no emulador Android, use `http://10.0.2.2:3000` ou `adb reverse tcp:3000 tcp:3000` e `adb reverse tcp:8081 tcp:8081`, que mantêm `localhost`).
- `make test` e `make validate` exigem o PostgreSQL de `make dev`: os testes da API criam e apagam um banco descartável (`TEST_DATABASE_URL`, ou `DATABASE_URL` como base).
- Variáveis do ambiente têm precedência sobre o `.env` (`scripts/with-env.sh`): `APP_ENV=ci make db-reset` é recusado mesmo com `APP_ENV=development` no `.env`.
- Sem terminal interativo, `make db-reset` exige `CONFIRM_DB_NAME=<POSTGRES_DB>`.
- O PostgreSQL publica a porta só em `127.0.0.1`; se a `5432` estiver ocupada, ajuste `POSTGRES_PORT` no `.env`.

**CI** (`.github/workflows/ci.yml`): executado com sucesso no GitHub Actions, inclusive com o PostgreSQL de serviço e a checagem de schema da `TASK-003` ([run 49444532480](https://github.com/lehnihon/bora-marca/actions/runs/49444532480)).

`make prod` constrói as imagens de `docker/`, roda a migration uma única vez e sobe PostgreSQL, Redis, API, worker, site, web e admin (`compose.prod.yaml`), em `127.0.0.1:4000`–`4003`, sem seed nem reset. Com `APP_ENV=ci` a stack usa e-mail em arquivo e mídia em disco; em `staging`/`production` a API exige URLs https e Brevo, e a mídia segue no volume `media-data`. TLS, proxy público e deploy remoto dependem do provedor. O primeiro build baixa as dependências dentro do Docker e passou de 30 minutos nesta máquina.

**Planejado e ainda não executável:** `make mobile`.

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
