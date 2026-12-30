# Arquitetura do Bora Marca

**Data de referência:** 2026-12-11
**Estado do repositório:** `documentation-only`
**Estado das decisões:** arquitetura-alvo aceita; implementação ainda não entregue

## 1. Propósito, estado atual e fontes relacionadas

Este documento descreve a **arquitetura-alvo** do Bora Marca e os limites técnicos para sua implementação. O que já existe: workspace pnpm/Turborepo, `packages/config`, `packages/contracts`, `Makefile`, `compose.yaml`, CI (`TASK-002`) a fundação de `apps/api` com PostgreSQL/Drizzle, Better Auth, perfil, consentimentos, papéis administrativos e auditoria (`TASK-003`), além de `packages/brand`, do site institucional static-first `apps/site` do shell de `apps/web` com contas, cliente HTTP e kit de formulários do backoffice `apps/admin` com gestão de papéis e da fundação de `apps/mobile` em Expo com sessão em SecureStore (`TASK-004`, em andamento). Não existem ainda mobile, domínios comerciais, filas reais nem Dockerfiles.

Consequentemente:

- nomes de diretórios, comandos, variáveis e componentes ainda não implementados representam o desenho a ser construído;
- o estado de cada target `make` está na [seção 7](#7-automação-planejada);
- uma decisão `Accepted` nos ADRs significa concordância arquitetural, e não conclusão da implementação;
- versões ainda não fixadas serão escolhidas e registradas na etapa indicada, sem inferência neste documento.

A intenção de produto, as jornadas e a matriz de paridade entre clientes são detalhadas no [PRD](PRD.md). O modelo físico e os relacionamentos de dados são detalhados em [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md). A identidade visual e as regras de implementação da experiência pertencem, respectivamente, a [docs/BRAND.md](docs/BRAND.md) e [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). A priorização por fases pertence ao [ROADMAP](docs/ROADMAP.md), e a decomposição operacional pertence às [tasks](docs/tasks/). Este documento liga essas referências sem substituí-las.

### 1.1 Sumário

1. [Propósito, estado atual e fontes relacionadas](#1-propósito-estado-atual-e-fontes-relacionadas)
2. [Visão de sistema e limites arquiteturais](#2-visão-de-sistema-e-limites-arquiteturais)
3. [Estrutura do monorepo](#3-estrutura-do-monorepo)
4. [Aplicações e pacotes](#4-aplicações-e-pacotes)
5. [Módulos de domínio](#5-módulos-de-domínio)
6. [Infraestrutura e ambientes](#6-infraestrutura-e-ambientes)
7. [Automação planejada](#7-automação-planejada)
8. [Autenticação e autorização](#8-autenticação-e-autorização)
9. [Formulários e validação](#9-formulários-e-validação)
10. [Fluxos críticos](#10-fluxos-críticos)
11. [Convenções de API e dados](#11-convenções-de-api-e-dados)
12. [Segurança, LGPD e observabilidade](#12-segurança-lgpd-e-observabilidade)
13. [Migrations, seeds, backups e retenção](#13-migrations-seeds-backups-e-retenção)
14. [Estratégia de testes e quality gates](#14-estratégia-de-testes-e-quality-gates)
15. [Limites de deployment](#15-limites-de-deployment)
16. [Rastreabilidade e decisões pendentes](#16-rastreabilidade-e-decisões-pendentes)

## 2. Visão de sistema e limites arquiteturais

O ponto de partida é um **monolito modular com processo de worker separado**, e não uma coleção de microsserviços. O módulo de domínio é a unidade de organização; HTTP, persistência, filas e adapters são detalhes de composição. Essa escolha reduz custo operacional sem impedir escala independente de API e worker.

```mermaid
flowchart LR
    Visitor["Visitante do site institucional"]
    Customer["Cliente ou profissional"]
    Operator["Equipe de operação"]
    Site["apps/site<br/>Next.js 16<br/>conteúdo público static-first"]
    Web["apps/web<br/>Next.js 16"]
    Admin["apps/admin<br/>Next.js 16"]
    Mobile["apps/mobile<br/>Expo"]
    API["apps/api<br/>HTTP /api/v1 e /api/auth/*"]
    Worker["apps/api<br/>BullMQ worker"]
    DB[("PostgreSQL")]
    Redis[("Redis / BullMQ<br/>fora do ambiente local")]
    Storage["DigitalOcean Spaces<br/>privado + CDN público Pro"]
    Push["Expo Push"]
    Email["Email adapter<br/>Brevo"]
    EAS["Expo/EAS<br/>build e distribuição"]

    Visitor --> Site
    Customer --> Web
    Customer --> Mobile
    Operator --> Admin
    Site -.->|links públicos para o produto| Web
    Web -->|HTTPS| API
    Admin -->|HTTPS| API
    Mobile -->|HTTPS e deep links| API
    API --> DB
    API --> Redis
    Redis --> Worker
    Worker --> DB
    API --> Storage
    Worker --> Storage
    Worker --> Push
    Worker --> Email
    EAS -.-> Mobile
```

Há **quatro aplicações voltadas a usuários**: `apps/site`, `apps/web`, `apps/admin` e `apps/mobile`, além de `apps/api` e seu worker. O site institucional não compartilha layout autenticado, dados privilegiados ou deployment com as demais superfícies; sua relação com `apps/web` ocorre por navegação pública, não por fusão das aplicações.

No ambiente local, o Redis não existe: a composição usa o adapter `inline` atrás das portas de fila/notificação. Em CI, staging e produção, a integração real usa Redis e BullMQ. A topologia de referência e suas diferenças por ambiente estão na [seção 6](#6-infraestrutura-e-ambientes).

### 2.1 Limites explícitos

- **Sem arquitetura de anúncios.** Não há módulo, pipeline, inventário, segmentação publicitária, espaço patrocinado ou serviço de ads nesta arquitetura. O site institucional de `apps/site` pode apresentar o próprio produto, sua proposta e seu funcionamento com conteúdo verídico; isso não cria publicidade de terceiros nem exceção à proibição de anúncios.
- **Sem gateway sobre a contratação.** Preferências de pagamento são dados de domínio, por exemplo preferências e instruções não sensíveis associadas ao relacionamento comercial. A única cobrança é a mensalidade dos planos, em checkout hospedado e webhook da AbacatePay ([ADR 0018](docs/adr/0018-recurring-plan-billing-with-abacatepay.md)); não há tokenização própria, split, custódia nem taxa sobre contratações. Dados completos de cartão não devem ser persistidos.
- **Fornecedores atrás de portas/adapters.** O início da produção usa disco local ([ADR 0022](docs/adr/0022-local-disk-media-storage-first.md)); DigitalOcean Spaces ([ADR 0008](docs/adr/0008-media-storage-and-upload.md)) fica adiado. O acesso é sempre por `ObjectStoragePort`. E-mail usa a Brevo e o código por WhatsApp usa a Cloud API da Meta ([ADR 0017](docs/adr/0017-brevo-and-whatsapp-cloud-api-without-sms.md)). Push, observabilidade, hospedagem e APIs opcionais de mapas ainda não têm fornecedor escolhido e não podem ser presumidos.
- **Sem compartilhamento indiscriminado.** Código de domínio server-only, credenciais e adapters de infraestrutura nunca entram nos bundles de site, web, admin ou mobile.
- **Sem microserviços prematuros.** Extração só poderá ocorrer por necessidade medida e por um novo ADR.

## 3. Estrutura do monorepo

A base-alvo usa **pnpm workspaces + Turborepo**, TypeScript em modo `strict`, ESM e uma única lockfile. O Node.js será uma versão LTS fixada durante a fundação por meio dos arquivos de toolchain escolhidos e da configuração de CI. Não se declara aqui um número exato de Node.js; a versão LTS, a versão do pnpm e as demais versões de base serão fixadas na implementação da fundação e mantidas no lockfile quando aplicável.

A estrutura abaixo é intencional, não uma lista de arquivos já criados:

```text
bora-marca/
├── apps/
│   ├── api/
│   │   └── src/
│   │       ├── main.ts                 # entrypoint HTTP
│   │       ├── worker.ts               # entrypoint BullMQ
│   │       └── modules/                # módulos de domínio compartilhados
│   ├── site/
│   │   ├── app/
│   │   │   └── page.tsx                # planejado: `/` importa MarketingHomeScreen
│   │   ├── screens/
│   │   │   └── MarketingHomeScreen.tsx # planejado: homepage institucional completa
│   │   ├── components/
│   │   ├── hooks/
│   │   └── lib/
│   ├── web/
│   │   ├── app/                        # somente arquivos de rotas do App Router
│   │   ├── screens/                    # telas completas
│   │   ├── components/
│   │   ├── hooks/
│   │   └── lib/
│   ├── admin/
│   │   ├── app/                        # somente arquivos de rotas do App Router
│   │   ├── screens/                    # telas completas
│   │   ├── components/
│   │   ├── hooks/
│   │   └── lib/
│   └── mobile/                         # Expo Router e código React Native
├── packages/
│   ├── brand/
│   │   ├── tokens/                     # tokens de marca em formatos por plataforma
│   │   └── assets/                     # somente logos e assets estáticos da marca
│   ├── contracts/                      # schemas Zod e tipos DTO compartilhados
│   └── config/                         # tooling compartilhado, sem segredos
├── docs/
│   ├── adr/
│   └── tasks/
├── docker/
│   ├── api.Dockerfile                  # planejado: imagem base de API e worker
│   ├── site.Dockerfile                 # planejado: site institucional
│   ├── web.Dockerfile                  # planejado: aplicação web
│   └── admin.Dockerfile                # planejado: backoffice restrito
├── compose.yaml                        # planejado: somente PostgreSQL local
├── compose.prod.yaml                   # planejado: stack production-like com site
├── Makefile                            # planejado
├── pnpm-workspace.yaml                 # planejado
├── turbo.json                          # planejado
└── pnpm-lock.yaml                      # planejado; lockfile única
```

### 3.1 Regras de dependência

- `apps/*` podem depender de `packages/contracts` e do tooling aplicável de `packages/config` somente quando houver necessidade real; `apps/site` não precisa consumir contratos autenticados para publicar conteúdo institucional estático.
- `apps/site`, `apps/web`, `apps/admin` e `apps/mobile` podem consumir de `packages/brand` apenas os formatos de tokens e os assets estáticos apropriados à respectiva plataforma.
- `packages/brand` não depende de aplicações nem contém componentes, telas, hooks, regras de negócio, código server-only ou segredos. Ele não altera os limites de `packages/contracts` e `packages/config`.
- `packages/contracts` não depende de nenhuma aplicação, de NestJS, Drizzle, Better Auth server ou adapters de infraestrutura.
- `apps/api` é a única aplicação com acesso a segredos de servidor, conexão PostgreSQL, Redis e chaves privadas.
- Domínio não importa controllers, entrypoints ou adapters concretos. A composição de dependências fica nas bordas.
- Os entrypoints `main.ts` e `worker.ts` compartilham módulos de domínio e casos de uso, mas não iniciam dois servidores HTTP nem duplicam regras.
- `packages/config` centraliza configuração compatível de TypeScript, lint, testes e Turborepo; configurações específicas de runtime permanecem na aplicação correspondente.
- Não haverá pacote UI universal ou obrigatório entre site, web, admin e native. `packages/brand` compartilha identidade, não componentes. Um pacote de UI só poderá nascer quando houver repetição real, compatibilidade comprovada e benefício maior que o acoplamento.

A base de workspaces e a separação original entre web e admin estão registradas no [ADR 0001](docs/adr/0001-monorepo-structure.md). O [ADR 0005](docs/adr/0005-client-surfaces-and-experience.md) estende essa base com `apps/site` — o terceiro app Next.js —, a paridade funcional entre web e mobile e `packages/brand`, sem tornar o ADR 0001 `Superseded`.

## 4. Aplicações e pacotes

### 4.1 `apps/api`

- NestJS 12 em ESM, TypeScript `strict` e módulos organizados por domínio.
- Drizzle ORM sobre PostgreSQL. Queries ficam em repositories/adapters de persistência; o service define o limite da transação (`db.transaction`) e repassa `tx` aos repositories, sem montar SQL.
- Camadas por módulo ([ADR 0014](docs/adr/0014-api-layering-and-domain-errors.md)): controller valida entrada, delega a **um** método do service e serializa; service aplica autorização por recurso, regras, transação e auditoria e lança `DomainError`; regras puras ficam em `*.rules.ts`; repository só persiste e devolve linha, lista, `undefined` ou `boolean`, **nunca string/union de status como canal de erro** nem erro de domínio. O lint de `apps/api` impõe essas fronteiras.
- Erros específicos de cada módulo são factories em `<module>/<module>.errors.ts`; helpers HTTP reutilizáveis (`@IdempotencyKey()`, `@RequestId()`, `ZodPipe`, cursor) ficam em `src/common/`.
- Better Auth com Drizzle adapter para identidade e sessões; o detalhamento está na [seção 8](#8-autenticação-e-autorização).
- Zod para validação independente de toda entrada no backend, inclusive quando o mesmo schema de contrato for usado pelo cliente.
- Swagger/OpenAPI publicado em `/api/docs`. Em produção, sua exposição deve ser protegida ou desabilitada conforme a política de deployment.
- API REST versionada em `/api/v1`.
- Rotas do Better Auth em `/api/auth/*`, deliberadamente fora do prefixo de versão da API de negócio.
- Dois entrypoints explícitos:
  - `main.ts`: HTTP, middlewares, autenticação, controllers, validação e serialização de respostas;
  - `worker.ts`: consumers BullMQ, outbox dispatcher, retries e adapters de entrega.
- Ambos carregam os mesmos módulos de domínio e casos de uso. Jobs não chamam HTTP interno para reutilizar regras.

O backend permanece responsável por autorização, invariantes e consistência mesmo que uma tela ou aplicativo omita uma validação.

### 4.2 `apps/site`

Aplicação Next.js 16 **independente**, com App Router, para o site institucional e de marketing do próprio Bora Marca. Sua rota `/` apresenta o produto, a proposta para a cidade e os caminhos públicos para `apps/web`; ela não é a raiz de `apps/admin` nem uma homepage administrativa pública. Usa Tailwind CSS v4 e shadcn/ui sobre Base UI onde forem úteis, sem criar uma camada UI universal.

O conteúdo público é **static-first**: páginas pré-renderizadas e Server Components são o padrão, com interatividade somente onde necessária. Metadata, canonical URLs, Open Graph, `sitemap`, `robots` e eventuais dados estruturados de SEO devem descrever somente capacidades e informações reais. Cache, invalidação, build, variáveis de ambiente públicas e deployment são próprios, sem compartilhar sessão ou política de cache com web ou admin.

Em `apps/site`:

- `app/` contém somente arquivos de rotas do App Router; telas completas ficam em `screens/`, e `components/`, `hooks/` e `lib/` permanecem separados;
- no exemplo planejado, `apps/site/app/page.tsx` atende `/` e importa `apps/site/screens/MarketingHomeScreen.tsx`, que contém a tela completa;
- Server Components e fronteiras `'use client'` mínimas seguem as mesmas convenções dos demais apps Next.js;
- não há layout autenticado, Better Auth client obrigatório, sessão operacional, dados privilegiados ou segredos; links públicos conduzem às jornadas de `apps/web`;
- qualquer conteúdo que não possa ser pré-renderizado exige justificativa pública e política explícita de cache, sem transformar o site em uma segunda aplicação operacional.

Apresentar institucionalmente o próprio produto é permitido. A proibição de publicidade permanece integral: o site não terá anúncios de terceiros, espaços patrocinados, inventário publicitário, posicionamento pago ou métricas de ads.

### 4.3 `apps/web`

Aplicação Next.js 16 com App Router, Tailwind CSS v4, shadcn/ui sobre Base UI e cliente oficial do Better Auth. É a **versão web responsiva das jornadas centrais de `apps/mobile`** para clientes, profissionais e equipes de negócio, com paridade funcional entre as duas plataformas.

Paridade significa equivalentes de conta, descoberta, contratação, acompanhamento, avaliação, benefícios e gestão autorizada usando os mesmos contratos, invariantes e estados do domínio. Não significa portar literalmente telas, navegação ou componentes nativos para o navegador. A [matriz de paridade funcional e das exceções de plataforma no PRD](PRD.md#915-superfícies-cliente-e-paridade) define o escopo obrigatório e as diferenças admitidas; [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) define como adaptar hierarquia, navegação, entrada e densidade sem perder capacidades. Permissões nativas, SecureStore, deep links, push, câmera e localização podem exigir implementações específicas, mas uma exceção técnica não pode remover silenciosamente uma jornada central nem criar regra de negócio divergente.

Em `apps/web`:

- `app/` contém somente arquivos reconhecidos pelo App Router, como `page`, `layout`, `loading`, `error`, `not-found`, `template`, `default` e handlers `route` quando necessários;
- telas completas residem em `screens/` na raiz da aplicação e são importadas pelos arquivos de rota;
- componentes reutilizáveis, hooks e utilidades de cliente ficam respectivamente em `components/`, `hooks/` e `lib/`;
- Server Components são o padrão; `'use client'` fica restrito a componentes-folha ou fronteiras que realmente usam estado, eventos ou APIs do navegador;
- não se marca `app/`, um layout raiz ou uma árvore inteira como `'use client'` apenas para simplificar imports;
- verificação de autenticação e autorização no servidor continua obrigatória; esconder controles visuais não é controle de acesso.

### 4.4 `apps/admin`

Aplicação **separada e restrita** de `apps/site` e `apps/web`, também com Next.js 16 App Router, Tailwind CSS v4, shadcn/ui sobre Base UI e Better Auth client. Possui build, variáveis públicas, deployment, cache e superfície de autorização próprios. Sua raiz permanece parte do backoffice protegido; o site institucional nunca é colocado em `apps/admin/app/page.tsx` para reutilizar essa estrutura.

As mesmas regras de organização de `apps/web` aplicam-se integralmente a `apps/admin`: `app/` apenas para rotas, telas completas em `screens/` na raiz, separação de `components/`, `hooks/` e `lib/`, Server Components por padrão e `'use client'` somente nas fronteiras necessárias.

O módulo `admin` e os guards da API verificam o papel `admin` e o escopo de cada recurso. O frontend administrativo nunca é considerado uma fronteira de segurança por si só: o guard server-side do admin (`requireStaff`) só escolhe o que renderizar, e toda chamada a `/api/v1/admin/*` é revalidada pela API. Como em `apps/web`, o admin acessa a API por proxy same-origin, nunca é indexado e não oferece cadastro público.

### 4.5 `apps/mobile`

- React Native com Expo e Expo Router.
- Expo SDK 58 (React Native 0.88, Expo Router), com as bibliotecas nativas nas versões de `expo/bundledNativeModules.json`; versões exatas no `package.json` do app e na lockfile.
- `@better-auth/expo` no cliente de autenticação e `expo-secure-store` para material sensível de sessão.
- Deep links com scheme e domínios explicitamente configurados; origins usadas pelo aplicativo devem constar em `trustedOrigins` por ambiente.
- Expo Push para notificações, com device tokens associados ao usuário e sujeitos a consentimento, revogação e limpeza de tokens inválidos.
- Build e distribuição por Expo/EAS. O aplicativo não é um serviço Docker persistente.
- Formulários com Bit Form e Zod, conforme a [seção 9](#9-formulários-e-validação).
- As jornadas centrais e suas exceções nativas seguem a mesma matriz de paridade do PRD usada por `apps/web`, sem compartilhamento obrigatório de componentes UI.
- Nenhuma credencial server-only, connection string ou chave privada é aceita no bundle mobile.

### 4.6 `packages/contracts`

Contém schemas Zod isomórficos, tipos derivados e DTOs das operações compartilhadas. É a fronteira para reduzir divergência de payloads entre clientes e API, não um mecanismo para contornar validação server-side.

Podem ser compartilhados schemas de request/response, enums de domínio estáveis, estruturas de erro e paginação. Schemas exclusivamente visuais permanecem locais à aplicação. Objetos de persistência, entidades Drizzle, segredos, serviços Better Auth e código server-only são proibidos neste pacote.

### 4.7 `packages/config`

Centraliza presets de TypeScript, lint, formatação, testes e demais ferramentas comuns. Configurações publicadas para clientes não podem incluir valores secretos nem plugins que pressuponham acesso a infraestrutura de servidor.

### 4.8 `packages/brand`

Contém **somente design tokens de marca e assets estáticos de logo**, derivados de [docs/BRAND.md](docs/BRAND.md) e [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). Cores, tipografia, espaçamento, raios e demais tokens podem ser publicados em formatos apropriados, como CSS custom properties, entradas de tema Tailwind e representações JSON/TypeScript consumíveis por React Native, sem exigir um único runtime.

Site, web, admin e mobile podem consumir esses formatos para preservar a mesma identidade. O pacote não contém componentes React ou React Native, hooks, layouts, telas, ícones de funcionalidade, lógica de formulário, segredos ou código server-only. Tokens compartilhados **não formam um pacote UI universal** e não eliminam decisões locais de interação, acessibilidade ou plataforma. As fronteiras existentes de `packages/contracts` e `packages/config` permanecem inalteradas.

### 4.9 Limites de experiência e qualidade visual

[docs/BRAND.md](docs/BRAND.md) e [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) são normativos para a implementação visual das quatro superfícies, em conjunto com as jornadas e a matriz de paridade do PRD. Os limites arquiteturais são:

- a identidade deve ser específica do Bora Marca e do contexto local; não usar aparência genérica produzida por IA, templates de hero/dashboard sem intenção, gradientes ou glassmorphism automáticos, cards e pills repetitivos, decoração arbitrária ou animação sem função;
- tokens e logos compartilhados não autorizam um kit UI universal nem impedem componentes distintos por plataforma;
- usar conteúdo real e verificável, inclusive em SEO e demonstrações; não inventar depoimentos, avaliações, parceiros, métricas, usuários, cidades atendidas, certificações, capturas de tela ou outras provas sociais;
- atender **WCAG 2.2 nível AA** nas jornadas essenciais, com semântica, teclado, leitor de tela, foco visível, contraste, alvos de toque, ampliação/reflow, alternativa a movimento e estados comunicados sem depender somente de cor;
- revisar visualmente site, web, admin e mobile nas larguras representativas móvel, tablet e desktop definidas pelo design system, incluindo a menor largura suportada, ampliação, conteúdo longo em PT-BR e estados de loading, vazio, erro e sucesso;
- tratar revisão visual/design como evidência de qualidade e release, não como preferência estética opcional.

Na agenda profissional, a grade semanal ou mensal pode aproveitar largura de desktop, enquanto telas estreitas priorizam visão de dia ou lista cronológica, navegação explícita entre datas e acesso aos mesmos filtros e ações. Não se comprime uma grade de sete colunas até torná-la ilegível nem se usa overflow horizontal como única adaptação. Horários, timezone, profissional, estado e conflitos permanecem compreensíveis; drag-and-drop nunca é a única forma de reagendar, e toda ação possui alternativa por teclado/toque com foco e confirmação acessíveis. As exceções de apresentação não alteram disponibilidade, permissões, prevenção de conflito ou máquinas de estado.

## 5. Módulos de domínio

Os módulos abaixo são fronteiras lógicas iniciais dentro de `apps/api`. Eles podem compartilhar casos de uso por interfaces explícitas, mas não devem alterar tabelas de outro módulo sem passar pelo contrato de aplicação definido.

| Módulo | Responsabilidade principal |
|---|---|
| `auth` | Integração com Better Auth, sessões, origins, políticas de acesso e vínculos de identidade. |
| `users` | Perfis, preferências de usuário, contatos e dados permitidos pelo PRD. |
| `businesses` | Negócios, profissionais, equipes, localização/cobertura, bairros e timezone, preferências por categoria e configurações operacionais. |
| `claims` | Reivindicação de negócios por OTP, tentativas, expiração, fallback manual, evidências privadas e trilha de auditoria. |
| `catalog` | Serviços/produtos opcionais, categorias de orçamento, preços de referência `fixed`/`from`/`range`/`on_request`, duração e disponibilidade; fonte do matching por serviço/categoria. |
| `media` | Intenção/complete de upload direto, autorização de mídia, processamento Sharp, variantes, publicação/revogação CDN e retenção. |
| `profiles` | Página pública Pro, projeção de perfil gratuito/unclaimed, SEO e explicação de visibilidade; consome busca e ranking. |
| `search` | Filtros obrigatórios, cálculo de score orgânico, peso explícito de plano, desempates e proximidade aproximada. |
| `scheduling` | Agenda, disponibilidade, booking instantâneo, limites temporais, reservas, cancelamento/rebook e regras temporais do negócio. |
| `service-requests` | Pedidos diretos e abertos, briefing, matching, invitations, anexos privados, projeções de privacidade e ciclo de vida; submissão consome crédito de ação via `credits`. |
| `credits` | Saldo único de créditos de ação, recarga mensal de plano pago, consumo atômico por cotação ou promoção, contador/barra e idempotência; sem efeito em ranking. |
| `promotions` | Promoções de serviço, produto ou customizadas, publicação sem aprovação, limite de 5 ativas, home pública e moderação posterior. |
| `quotes` | Propostas independentes por negócio, valores, validade, aceite, fechamento dos concorrentes e liberação de contato pós-aceite. |
| `orders` | Pedidos internos confirmados, estados operacionais e relação com agenda/proposta; carrinho WhatsApp é handoff de cliente, não pedido. |
| `notifications` | Eventos, preferências, outbox, deliveries, caixa de oportunidades, ondas agendadas, lembretes, templates e adapters push/email; share WhatsApp não muda estado. |
| `tracking` | Consentimento, sessões temporárias, posições, leitura autorizada e retenção. |
| `reviews` | Avaliações, elegibilidade, revisões, denúncias, moderação e agregados; resposta pública do fornecedor permanece `R1+`. |
| `gamification` | Eventos, pontos, conquistas e regras de progressão previstas no produto. |
| `subscriptions` | Planos, assinatura por `business_id`/usuário, `professional_plus` (página, peso, oportunidade e recarga de créditos), `customer_pro` (selo e recarga de créditos), `monthly_credit_quota = 3`, `quote_lead_early_access_minutes` e entitlements temporais, sem gateway. |
| `admin` | Casos de uso administrativos, moderação e operações privilegiadas. |
| `audit` | Registro de ações sensíveis, ator, recurso, contexto e correlação. |

### 5.1 Preferências de pagamento e anúncios

Preferências de pagamento podem ser modeladas como dados descritivos de `users`, `businesses` ou `subscriptions`, de acordo com [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md). Isso **não** autoriza adicionar gateway, cobrança automática, armazenamento de cartão ou webhooks financeiros. Não existe arquitetura de anúncios nem espaço reservado para tal subsistema.

### 5.2 Mídia e object storage

`media_assets` centraliza metadados e `media_variants` os derivados; vínculos tipados cobrem perfil, serviços, produtos, solicitações e evidências de claim. `ObjectStoragePort` separa o domínio dos binários: o adapter local usa filesystem/double, e staging/produção usam **DigitalOcean Spaces** com prefixos `private/uploads`, `private/media` e `public/profiles`, conforme o [ADR 0008](docs/adr/0008-media-storage-and-upload.md).

- A API valida finalidade, quota, autorização, tipo e tamanho e emite URL pré-assinada de upload direto curta. `complete` enfileira processamento idempotente no worker com Sharp, que valida magic bytes/pixels, remove EXIF/GPS de toda imagem e gera variantes WebP sem upscale.
- Clientes web/mobile reduzem com `expo-image-manipulator` e exibem com `expo-image`; fallback JPEG cobre navegador sem WebP. Compressão do cliente nunca substitui a validação server-side.
- URL assinada curta é obrigatória para mídia privada. CDN público entrega somente derivados de negócio `professional_plus` ativo; perfil gratuito, anexos, evidências e reviews não têm URL pública.
- Existe uma única logo/imagem principal por negócio (foto ou logo); não há avatar de usuário/staff, foto em review ou comprovante de pagamento. Expiração do Pro revoga/purga derivados públicos sem apagar master, vínculos ou histórico.
- Retenção, lifecycle e reconciliação removem objetos órfãos, variantes e metadados conforme a classe; uploads incompletos expiram. A troca de storage não altera casos de uso.

### 5.3 Pedido aberto, matching e ondas

`service-requests` é o dono do pedido direto e do `open_category`; `catalog`/`businesses` fornecem categorias, serviços ativos ou `business_quote_categories`, área, claim e preferência por categoria. O matching une essas duas fontes de oferta e roda em worker idempotente a partir de outbox, nunca no caminho síncrono como fonte não recuperável. Perfil sem itens pode receber orçamento pelas categorias declaradas, mas não booking interno sem serviço nem carrinho interno sem produto.

- O request aberto dura 48h e referencia categoria/serviço, bairro público e endereço/mídia protegidos.
- Todos os elegíveis recebem invitation durável, sem limite arbitrário; lotes e backpressure não podem omitir destinatário.
- `priority`/`standard` é materializado com o entitlement vigente no `created_at`; `priority` disponível em `t0`, `standard` em `t0+6h` se houver prioritário, ou `t0` se não houver.
- A onda padrão é um job durável; antes do envio, o worker revalida request aberto, ausência de aceite, categoria/área, opt-out e preferências.
- Projeções pública/protegida são contratos distintos. Somente iniciais/bairro/categoria/descrição/urgência/janela saem na onda; mídia, endereço, coordenadas e contato exigem aceite e autorização dos escolhidos.
- Cada negócio vê apenas a própria invitation/quote. O aceite é um único commit lógico: fecha concorrentes, revoga acessos e libera contato/mídia ao cliente e negócio escolhido.
- WhatsApp/e-mail são atalhos externos pós-aceite; não há chat, e abrir um atalho não altera estados.

### 5.4 Perfil público, visibilidade e busca

`profiles` compõe a página pública e suas projeções; `search` aplica política de visibilidade, filtros e score. Visitante sem login vê somente página completa de `professional_plus` ativo e página mínima de `unclaimed`; cliente autenticado também vê perfis gratuitos aprovados. `unclaimed` nunca recebe mídia, catálogo, agenda, WhatsApp, reviews ou peso. O detalhamento está no [ADR 0009](docs/adr/0009-professional-public-profile-and-visibility.md).

- A página Pro é SSR/SEO/Open Graph e pode ser compartilhada; visitante consulta disponibilidade, mas confirmação de reserva exige login.
- O score orgânico usa correspondência 30, distância aproximada 25, disponibilidade 15, avaliações bayesianas 15, confiabilidade 10 e completude 5, com valor neutro para dados ausentes.
- `professional_plus` ativo multiplica o score orgânico por `1,25` após todos os filtros obrigatórios. Badge e regra são explícitos; não há topo garantido, leilão de posição ou efeito na ordem de quotes.
- Gamificação é selo/desempate, não percentual oculto. Reviews exigem contratação real `completed`. Expiração/suspensão/opt-out revogam página, link, mídia pública e peso sem apagar dados.
- Exceção limitada: card/detalhe público de promoção ativa de perfil gratuito pode mostrar nome do negócio, oferta, imagem, categoria e cidade, mas perfil completo, catálogo e contato exigem login.

### 5.5 Localização, geocoding e distância

`businesses` é dono de locais, áreas e `neighborhoods` (centroide por cidade, fonte e precisão). `GeocodingPort` isola CEP/endereço com cache e fallback; GPS opcional e pin manual são alternativas consentidas, conforme [ADR 0010](docs/adr/0010-location-and-proximity.md).

- `location_precision`, `coordinates_source`, `accuracy_m`, `geocoded_at`, `geocoding_provider` e `location_visibility` acompanham a coordenada; endereço exato é privado quando `neighborhood_only`.
- Busca usa centroide de bairro ou GPS efêmero consentido. Cobertura valida município/raio; candidatos usam bounding box e distância via Haversine, sem exigir API paga ou PostGIS no MVP. Precisão baixa/ausente produz score neutro e nunca distância inventada.
- Busca, favoritos e detalhes do perfil aceitam `from` (slug do bairro onde o cliente está): mede a faixa sem filtrar a área atendida; slug desconhecido é ignorado. O cliente guarda só o slug (cookie `httpOnly` no web, SecureStore no app), nunca a posição (`TASK-047`).
- Endereço/coordenada de pedido permanecem protegidos até o aceite; logs, métricas, DTOs públicos e páginas não expõem coordenadas exatas.

### 5.6 Agendamento instantâneo, limites e localização

O fluxo público de `scheduling` cria appointment `confirmed` na mesma transação que valida slot/capacidade e limites, sem aprovação do profissional; `pending_provider` permanece apenas em fluxo manual opcional/legado. O detalhamento está no [ADR 0011](docs/adr/0011-instant-booking-and-anti-abuse.md).

A disponibilidade tem uma regra só (`dayCalculator`): antecedência mínima do negócio e, com no máximo um profissional ativo, agenda única; com equipe, o horário sem profissional ocupa todos e é ocupado por qualquer um. As escritas travam a linha do negócio, porque a constraint de exclusão não cruza horários com e sem profissional (`TASK-048`).

- Limites do cliente: 1 ativo por staff escolhido (ou negócio quando não há staff) e 3 futuros globalmente. Contam somente `confirmed`, `on_the_way` e `in_progress` com `ends_at > now()` em UTC.
- `ends_at <= now()` libera a cota mesmo sem baixa; o passado permanece “Aguardando atualização do profissional”, não vira `completed` automaticamente e não gera review/pontos.
- Cancelar libera imediatamente; novo horário no mesmo profissional usa cancelar-e-reservar. Verificação de conta/contato, rate limit, cooldown e bloqueio pelo profissional mitigam abuso com auditoria.
- Compartilhar resumo no WhatsApp após confirmar é handoff externo sem mutação de estado. Pagamento/depósito/multa não existem.

### 5.7 Créditos unificados de ação

`credits` é dono de `credit_grants` e `credit_consumptions`, conforme [ADR 0013](docs/adr/0013-unified-credits-and-professional-promotions.md), que substitui o modelo de créditos do [ADR 0012](docs/adr/0012-customer-pro-plan-and-quote-credits.md). Existe um saldo único por usuário, teto 5 e nenhuma expiração individual enquanto a conta estiver ativa.

- Todo usuário recebe 1 crédito inicial permanente, sem cota mensal no `free`, e +1 permanente por nível 2–4, uma vez, sem substituição. Enquanto houver ao menos um plano pago ativo (`customer_pro`/`professional_plus`), há uma única recarga de +3 por mês-calendário UTC por usuário, limitada ao teto 5; os dois planos não somam. Crédito excedente é descartado, sem saldo pendente.
- Cada `service_request` direto/aberto (`action_type = quote_request`) ou promoção publicada (`action_type = promotion_publish`) consome 1 crédito na mesma transação, com lock dos lotes, escolha FIFO determinística, unique por recurso e idempotência. Rascunho, erro técnico/validação não consome; cancelar/expirar/pausar/encerrar não devolve crédito, salvo ajuste administrativo auditado.
- `professional_plus` credita a recarga no `user_id` titular da concessão; esse usuário pode usar o saldo em promoções de qualquer negócio onde tenha membership autorizado. Créditos não são transferíveis, vendáveis, convertíveis em dinheiro ou usados como pagamento e não alteram ranking, busca, propostas ou agenda.
- O contador/barra único `X/5` do app deriva dos lotes/consumos ativos (sem saldo mutável paralelo), mostra próxima recarga/motivo de bloqueio e não separa visualmente créditos de cotação e promoção.
- Não existem cupons, `benefit_campaigns`/`benefit_redemptions`, resgates de parceiros ou early access/alertas de novas vagas no MVP. Pontos servem a níveis/selos e não são resgatáveis.

### 5.7.1 Cobrança dos planos

`billing` cobra só a mensalidade de `professional_plus` e `customer_pro`, conforme o [ADR 0018](docs/adr/0018-recurring-plan-billing-with-abacatepay.md). `PaymentProviderPort` tem os adapters `abacatepay` (API v2) e `memory`. O preço mensal fica em `plan_prices`, editável só por `admin`, e vale para novas assinaturas. O checkout é hospedado pela AbacatePay; o estado vem do webhook `POST /api/webhooks/abacatepay` (fora de `/api/v1`, corpo cru, segredo em `X-Webhook-Secret` e assinatura HMAC opcional), deduplicado por `billing_webhook_events`, e um sweep reconcilia com o provedor. A plataforma não guarda dados de cartão e não intermedeia a contratação entre cliente e profissional.

### 5.8 Promoções profissionais e home pública

`promotions` é dono de `promotion_posts`/`promotion_reports`. Profissional `claimed`/aprovado e cidade ativa publica promoção de item ativo ou oferta customizada com categoria, título, descrição e termos opcionais; imagem é opcional e reaproveita mídia aprovada do negócio/item.

- Publicação é imediata após validação, sem aprovação prévia e sem push; consome 1 crédito unificado, dura 7 dias por padrão/máximo 30 e respeita 5 promoções ativas por perfil. Pausar/encerrar/expirar/remover não devolve crédito. Denúncia e administração podem pausar/remover com auditoria.
- A home pública de clientes (`apps/web`/app) exibe seção própria “Promoção” filtrada por cidade/área, com pagos e gratuitos no mesmo tratamento/posição e ordenação orgânica/rotativa sem boost, leilão ou “patrocinado”. `unclaimed`, suspensos, inativos e expirados não entram; `apps/site` institucional permanece sem promoções.
- Promoção de perfil gratuito tem card/detalhe público limitado (nome do negócio, oferta, imagem, categoria e cidade), mas perfil completo, catálogo e contato exigem login. Sem cupom, código promocional, checkout ou pagamento pela plataforma; pagamento segue direto entre cliente e profissional.


## 6. Infraestrutura e ambientes

### 6.1 Regra local

**O único serviço Docker obrigatório no desenvolvimento local é PostgreSQL.** API, site, web, admin e Expo rodam diretamente no host. O arquivo futuro `compose.yaml` declara somente o banco, com healthcheck e volume de desenvolvimento.

Filas e notificações dependem de portas, com adapter local `inline`. Nesse modo, o trabalho é executado no processo do chamador ou por dispatch local equivalente, sem Redis.

> **Limitação importante:** `inline` serve apenas para desenvolvimento e smoke tests. Ele não reproduz retries reais, backoff de fila, concorrência entre consumers, leases, recuperação após crash, ordenação, backpressure ou comportamento distribuído do BullMQ. Um teste verde com `inline` não comprova nenhuma dessas propriedades.

CI, staging e produção usam Redis/BullMQ reais. CI deve executar testes de integração contra Redis e PostgreSQL reais efêmeros; staging e produção executam serviços reais e workers independentes. Não é permitido promover `inline` como substituto de produção.

### 6.2 Matriz de ambientes

| Aspecto | Local | CI | Staging | Produção |
|---|---|---|---|---|
| PostgreSQL | Único container Docker, via `compose.yaml` | Instância real efêmera para migrations e integração | Instância real isolada | Instância real protegida, backups e alta disponibilidade conforme provedor |
| Filas | Adapter `inline`; sem Redis | Redis/BullMQ real nos testes de integração | Redis/BullMQ real e worker separado | Redis/BullMQ real, worker separado e métricas |
| API/site/web/admin | Processos no host via Turborepo | Build e testes no runner | Serviços com configuração de staging | Processos/containers separados e escaláveis |
| Site público | Next.js no host via Turborepo, com conteúdo institucional static-first | Build, pré-renderização e validações de SEO/conteúdo | Build e cache independentes, com URLs de staging | Build, cache e deployment independentes; conteúdo público static-first e SEO verificável |
| Mobile | Expo no host, emulador ou dispositivo | Testes e builds EAS quando aplicável | Build interno com origins de staging | Build EAS e distribuição pelos canais definidos |
| Object storage | Adapter local no host ou double de teste | Adapter/Spaces isolado de teste quando o cenário exigir | Spaces real isolado com CDN/prefixos de staging | DigitalOcean Spaces, CDN público Pro, lifecycle, retenção e reconciliação |
| Push/email | Adapter local, sem entrega externa implícita | Doubles, exceto testes explicitamente dedicados | Adapters reais com destinatários controlados | Adapters reais, credenciais e monitoração |
| Dados | Seeds determinísticos de desenvolvimento | Fixtures e dados sintéticos | Dados sintéticos ou anonimizados | Nenhum seed ou reset pela implantação |
| Migrations | Após healthcheck do banco | Validação em banco efêmero | Job one-shot controlado | Job one-shot controlado e auditável |
| Segredos | Arquivos locais ignorados pelo Git | Segredos efêmeros de CI | Secret store do ambiente | Secret store, menor privilégio e rotação |
| Observabilidade | Logs estruturados locais | Relatórios e artefatos de teste | Logs, métricas, traces e alertas de validação | Logs, métricas, traces, alertas e auditoria |

### 6.3 Topologia production-like

O futuro `compose.prod.yaml` reúne **PostgreSQL, Redis, API, worker, site, web e admin**, usando os Dockerfiles planejados `docker/api.Dockerfile`, `docker/site.Dockerfile`, `docker/web.Dockerfile` e `docker/admin.Dockerfile`. API e worker podem compartilhar a imagem gerada por `docker/api.Dockerfile`, mas possuem comandos, healthchecks, políticas de escala e recursos distintos. O site mantém build, configuração pública, cache e deployment separados de web e admin, ainda que a referência Compose os orquestre juntos.

Essa stack serve como referência production-like e validação integrada. Ela não obriga o provedor final a executar PostgreSQL em container nem elimina serviços gerenciados. Expo/EAS compila e distribui `apps/mobile`; não haverá serviço mobile long-running no Compose nem `mobile.Dockerfile` planejado.

Os limites de infraestrutura estão no [ADR 0002](docs/adr/0002-local-infrastructure.md); a inclusão de `apps/site` nessa topologia é uma extensão de superfície registrada no [ADR 0005](docs/adr/0005-client-surfaces-and-experience.md), sem alterar as decisões de fila ou adapters. DigitalOcean Spaces, CDN e lifecycle são serviços externos configurados por adapter ([ADR 0008](docs/adr/0008-media-storage-and-upload.md)); não viram containers persistentes no Compose, e o adapter local/double preserva o desenvolvimento sem segundo serviço Docker.

## 7. Automação planejada

**Status:** `AVAILABLE` = implementado e executado com sucesso; `UNVERIFIED` = implementado, mas não executado; `PLANNED` = ainda não existe. O `Makefile` e o `compose.yaml` existem desde a `TASK-002`; `compose.prod.yaml` não existe.

| Target futuro | Status | Contrato planejado |
|---|---|---|
| `make help` | `AVAILABLE` | Lista targets e descreve pré-requisitos sem executar mudanças. |
| `make setup` | `AVAILABLE` | Valida toolchain e ambiente, instala dependências e orienta a configuração local. |
| `make dev` | `AVAILABLE` | Valida variáveis, executa `docker compose up -d postgres`, aguarda healthcheck, aplica migrations e inicia API, site, web e admin no host via Turborepo; mobile permanece separado. |
| `make mobile` | `PLANNED` | Inicia Expo separadamente no host, após validação do ambiente mobile. |
| `make dev-down` | `AVAILABLE` | Encerra a infraestrutura Docker local sem apagar volumes implicitamente. |
| `make logs` | `AVAILABLE` | Exibe logs da infraestrutura local; processos do host continuam visíveis em seus terminais. |
| `make db-seed` | `AVAILABLE` | Carrega dados determinísticos apenas no banco de desenvolvimento. |
| `make db-reset` | `AVAILABLE` | Recria o banco somente com guard explícito de desenvolvimento e confirmação destrutiva. |
| `make prod` | `PLANNED` | Faz build production-like de API/worker, site, web e admin, executa migration one-shot controlada e sobe PostgreSQL, Redis, API, worker, site, web e admin conforme `compose.prod.yaml`. |
| `make prod-down` | `PLANNED` | Encerra a stack production-like sem seed, reset ou remoção implícita de volumes. |
| `make prod-logs` | `PLANNED` | Consulta logs da stack production-like. |
| `make prod-ps` | `PLANNED` | Mostra estado dos serviços production-like. |
| `make build` | `AVAILABLE` | Executa builds afetados via Turborepo. |
| `make lint` | `AVAILABLE` | Executa lint com cache e escopo de workspace. |
| `make typecheck` | `AVAILABLE` | Executa TypeScript em modo `strict` em todos os projetos. |
| `make test` | `AVAILABLE` | Executa testes unitários, de contrato e integração aplicáveis. |
| `make validate` | `AVAILABLE` | Agrega os quality gates automatizáveis definidos para validação completa; a revisão visual/design manual da seção 14 permanece obrigatória e registrada antes de release. |

### 7.1 Sequências obrigatórias

O fluxo planejado de `make dev` é, nesta ordem:

1. validar toolchain e variáveis de ambiente;
2. executar `docker compose up -d postgres` usando `compose.yaml`;
3. aguardar o healthcheck do PostgreSQL, com timeout e erro útil;
4. aplicar migrations pendentes uma única vez;
5. iniciar `dev` de API, site, web e admin no host pelo Turborepo.

Mobile permanece em fluxo separado com `make mobile`, pois emuladores, dispositivos e credenciais Expo possuem ciclo próprio.

O fluxo planejado de `make prod` faz build dos artefatos de API/worker, site, web e admin, executa **uma migration job controlada e one-shot** e então sobe/atualiza PostgreSQL, Redis, API, worker, site, web e admin de forma compatível com o schema. Nunca executa seed ou reset. As réplicas da API não devem disputar migrations no startup.

Um eventual `make deploy` remoto está **adiado** até a escolha do provedor, estratégia de rede, secrets, registry e rollback. Não faz parte dos targets atualmente planejados para implementação imediata.

## 8. Autenticação e autorização

A arquitetura adota Better Auth de ponta a ponta, conforme o [ADR 0004](docs/adr/0004-authentication.md).

### 8.1 Servidor e schema

- Better Auth usa o Drizzle adapter sobre o mesmo PostgreSQL lógico, respeitando o schema definido em [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md).
- O Better Auth é o dono do **schema gerado de autenticação**. O resultado gerado e suas migrations são versionados e revisados; tabelas de auth não devem ser editadas manualmente em paralelo nem duplicadas no domínio.
- O processo de migrations da API aplica mudanças de forma controlada. Atualizações do Better Auth exigem regeneração, revisão do diff e teste de migration.
- Composição fixada na `TASK-003`, só com APIs oficiais e sem pacote comunitário: o handler `toNodeHandler(auth)` do Better Auth é montado no Express do Nest em `/api/auth/{*splat}`, antes do body parser JSON; um guard global do Nest lê a sessão com `auth.api.getSession` e monta o ator (usuário, sessão e papéis administrativos ativos). Rotas são protegidas por padrão; `@Public()` é exceção explícita.
- Cookies `httpOnly`, `SameSite=Lax`, `Secure` fora de HTTP local e prefixo `bora_marca`; cadastro exige e-mail verificado antes do login; reset de senha revoga sessões; sessão de 7 dias, renovada a cada 1 dia.
- CSRF: em `/api/v1`, toda mutação com cookie exige `Origin`/`Referer` da allowlist; em `/api/auth/*`, mutação com `Origin` fora da allowlist ou com cookie sem `Origin` é recusada (cliente nativo sem cookie nem `Origin` continua aceito). O app Expo, que não envia `Origin`, se identifica pelo header `expo-origin` (só considerado na ausência de `Origin`): é aceito quando o scheme do app (`boramarca://`) está em `TRUSTED_ORIGINS`, como no Better Auth, e repassado como `Origin` à checagem do Better Auth. Um site não envia esse header cross-origin sem preflight, recusado pelo CORS. CORS só para `TRUSTED_ORIGINS`, com credenciais.
- Rate limits do Better Auth persistidos em `rate_limit` (PostgreSQL), por IP. O IP vem de `req.ip` com `trust proxy = TRUST_PROXY_HOPS` e é repassado num header definido pelo servidor, de modo que `X-Forwarded-For` forjado não troca o balde.
- Funções administrativas exigem sessão criada há no máximo `ADMIN_SESSION_MAX_AGE_SECONDS` (padrão 12h); é a "autenticação reforçada" do MVP até existir segundo fator.
- `/api/auth/*` é a fronteira de autenticação; `/api/v1` contém os recursos de negócio protegidos por guards e políticas.

### 8.2 Web e admin

`apps/web` e `apps/admin` usam Better Auth client e sessões por cookies. Cookies devem usar `HttpOnly`, `Secure` fora de HTTP local, política `SameSite` compatível com os fluxos e escopo mínimo de domínio/path. Tokens de sessão não devem ser persistidos em `localStorage`. Em `apps/web`, o Next faz proxy same-origin de `/api/auth/*` e `/api/v1/*` para `API_INTERNAL_URL` (somente a origem da API, obrigatória fora de development/ci): o cookie fica first-party no domínio do web app e a API continua validando o `Origin` do web app pela allowlist; o guard de páginas autenticadas consulta `/api/v1/me` no servidor repassando apenas o cookie da requisição. Antes do release, staging precisa comprovar que o IP do cliente chega à API pelo proxy (`X-Forwarded-For` + `TRUST_PROXY_HOPS`), para que os rate limits por IP não agrupem todos os usuários no IP do servidor web. `apps/site` não participa desse fluxo por padrão: seu conteúdo institucional é público e não possui layout autenticado ou dados privilegiados.

CORS usa allowlist explícita por ambiente, sem curinga com credenciais. Proteções CSRF incluem validação de origem e os mecanismos suportados pelo Better Auth para métodos mutáveis. Login, recuperação, reautenticação e endpoints sensíveis recebem rate limiting por combinações adequadas de IP, conta e dispositivo.

### 8.3 Mobile

`apps/mobile` usa `@better-auth/expo` e `expo-secure-store`. Não reutiliza cookies do navegador como mecanismo genérico de sessão nativa: a sessão fica no SecureStore e segue como header `Cookie` + `expo-origin` nas chamadas a `/api/auth` e `/api/v1`, com `credentials: 'omit'`. Deep links de retorno usam o scheme registrado `boramarca`, cuja origem `boramarca://` consta em `trustedOrigins`; o destino pós-login vindo de deep link passa por lista fechada de rotas internas, e entradas arbitrárias de redirect não são aceitas. Logout e `401` usam o `sign-out` do plugin, que limpa o SecureStore antes da chamada (inclusive sem rede).

Logout, revogação, expiração e troca de dispositivo devem invalidar o estado local sem deixar tokens em logs ou analytics. Permissões de push são independentes da sessão e podem ser revogadas pelo usuário.

### 8.4 RBAC e propriedade de recursos

Os papéis iniciais são `customer`, `provider`, `business_staff` e `admin`. RBAC é uma primeira barreira, não a única:

- policies verificam papel, vínculo ativo com o negócio e permissões da operação;
- queries de recursos incluem escopo de tenant/proprietário quando aplicável;
- `business_staff` só acessa negócios aos quais está vinculado;
- mapeamento implementado em `apps/api/src/modules/authz/business-policies.ts`: membership `owner`/`manager` ativo → `provider`; `staff` ativo → `business_staff`; convite ou vínculo suspenso não autoriza; papel administrativo não dá acesso implícito a negócio. A tabela `business_members` chega com a `TASK-005`;
- `provider` não obtém automaticamente acesso a todos os dados de um negócio;
- `customer` só acessa os próprios dados e recursos explicitamente públicos;
- em pedido aberto, somente membros `owner`/`manager` autorizados a responder orçamento acessam a invitation/quotes do próprio negócio; nenhum negócio acessa description privada, mídia, endereço completo, contato ou quotes de concorrentes antes do aceite;
- após o aceite, o serviço de autorização libera a projeção protegida somente ao cliente e negócio escolhido e revoga os demais convidados;
- `admin` tem ações privilegiadas auditadas e, quando cabível, escopo operacional restrito;
- testes devem cobrir tanto negação entre papéis quanto negação entre recursos do mesmo papel.

## 9. Formulários e validação

A decisão obrigatória para web, admin e mobile está no [ADR 0003](docs/adr/0003-form-validation.md).

- Biblioteca oficial: [Bit Form](https://gitlab.com/kenji.ccp-group/bit-form).
- Pacote npm: [`@lehnihon/bit-form`](https://www.npmjs.com/package/@lehnihon/bit-form).
- Uso previsto com React, Next.js, React Native e Zod em `apps/web`, `apps/admin` e `apps/mobile`; o conteúdo estático de `apps/site` não exige Bit Form.
- A versão será fixada **na implementação dos formulários**, registrada nos manifests e na `pnpm-lock.yaml`; nenhuma versão é presumida aqui.
- Compatibilidade com Next.js 16, React Native e a versão do Expo SDK deve ser verificada por testes antes da adoção em cada fluxo.
- **Sempre Bit Form para máscaras e validação:** todo formulário usa `@lehnihon/bit-form/mask` para máscaras (presets como `maskPhone`, `maskCEP`, `maskBRL`, `maskDate`, `maskTime` ou fábricas `createPatternMask`/`createCurrencyMask`) e `@lehnihon/bit-form/resolvers/zod` para validação. Outra biblioteca de máscara, formatação manual em handlers e validação ad hoc em componentes não são permitidas. Cada superfície mantém um kit reutilizável de campos ligados ao Bit Form em `components/form/` (texto, textarea, número/valor, telefone, CEP, data, hora, select, combobox, radio group, checkbox, switch e resumo de erros), com label, descrição, máscara, erro e acessibilidade embutidos; web/admin usam shadcn/ui com Base UI e mobile usa componentes nativos. O kit não é compartilhado entre superfícies sem ADR. Nomes conferidos na versão `2.2.35`; ver [ADR 0003](docs/adr/0003-form-validation.md#máscaras-e-validação-sempre-pelo-bit-form).

### 9.1 Divisão dos schemas

**Schemas de contrato compartilhados** vivem em `packages/contracts` quando representam semântica da API e são reutilizáveis sem dependências de runtime específico. Exemplos incluem payload de criação de uma solicitação e estrutura de atualização de perfil.

**Schemas locais de formulário** vivem na aplicação quando contêm apenas preocupações de interface, como confirmação de senha, aceite de termos, campos condicionais, máscaras ou etapas de wizard. Antes do submit, o formulário produz o DTO do contrato no formato canônico (sem máscara: telefone E.164, CEP só dígitos, dinheiro em minor units, datas ISO); campos locais não são enviados acidentalmente.

O backend valida cada request independentemente com Zod e reaplica regras de domínio, autorização e invariantes de banco. Reutilizar um schema não transforma o cliente em fonte confiável e não elimina validações transacionais.

### 9.2 Respostas `422` e associação aos campos

Erros de validação semântica de payload usam HTTP `422` e o envelope padronizado da API. A resposta deve conter código estável, `requestId` e `fieldErrors` endereçáveis por paths compatíveis com o payload, além de eventuais erros globais.

Os formulários Bit Form devem:

1. normalizar o path recebido para o nome interno do campo;
2. associar erros conhecidos aos respectivos inputs;
3. apresentar erros globais ou desconhecidos, sem descartá-los: em toast na web e no app, no resumo do formulário no admin;
4. preservar valores não sensíveis já digitados e permitir nova tentativa;
5. evitar duplicar mensagens ou expor stack traces e detalhes internos.

O contrato de erro e seu mapper possuem testes de contrato. Erros `401`, `403`, `409` e `429` não devem ser mascarados como erro de campo `422`.

### 9.3 Cliente HTTP e tratamento de erros nos clientes

Para que web, admin e mobile não repitam fetch, parse de erro e mapeamento em cada tela:

- cada superfície tem **um** cliente HTTP em `lib/api/` que trata base URL, credenciais/sessão, `x-request-id` e `Idempotency-Key`, desembrulha `data` (e `meta.page` em listas) validando com `dataEnvelopeSchema`/`pageEnvelopeSchema`, e converte toda resposta de erro em um `ApiRequestError` tipado validado por `apiErrorSchema` de `packages/contracts`; resposta fora do envelope vira erro `internal_error` genérico;
- telas e hooks decidem por `error.code` (`unauthenticated`, `forbidden`, `not_found`, `conflict`, `idempotency_key_reused`, `validation_failed`, `rate_limited`, `service_unavailable`), nunca pela mensagem ou só pelo status;
- **um** mapper `422 → Bit Form` por superfície em `lib/`, usado pelo kit `components/form/`; nenhuma tela mapeia `fieldErrors` manualmente;
- chamadas e estado de servidor ficam em `hooks/` (ou Server Components/handlers no Next.js); `screens/` compõem UI e não fazem fetch nem regra inline;
- tratamento de `401` (redirecionar para login) e `429`/`503` (mensagem e nova tentativa) é central no cliente HTTP ou num boundary, não repetido por tela;
- não existe pacote compartilhado de cliente HTTP entre superfícies sem ADR; o que é comum entre elas é o contrato em `packages/contracts`.

## 10. Fluxos críticos

### 10.1 Notificações confiáveis com outbox

Notificações usam **transactional outbox** ou mecanismo equivalente que preserve as mesmas garantias. A alteração de domínio e o evento outbox são gravados na mesma transação PostgreSQL. Um dispatcher publica eventos pendentes; consumers e deliveries são idempotentes para suportar entrega pelo menos uma vez.

```mermaid
sequenceDiagram
    actor User as Usuário
    participant API as apps/api HTTP
    participant DB as PostgreSQL
    participant Relay as Outbox dispatcher
    participant Queue as QueuePort
    participant Worker as BullMQ worker
    participant Adapter as Push/Email adapter

    User->>API: Mutation em /api/v1
    API->>DB: Transação de domínio + evento outbox
    API-->>User: Resposta após commit
    Relay->>DB: Claim de eventos pendentes
    Relay->>Queue: Publicação com eventId
    Queue->>Worker: Entrega via Redis/BullMQ
    Worker->>DB: Cria ou recupera delivery idempotente
    Worker->>Adapter: Envio com chave de idempotência
    Adapter-->>Worker: Resultado ou erro classificado
    Worker->>DB: Registra status, attempts e nextRetryAt
    Worker-->>Queue: Ack, retry com backoff ou dead letter
```

No ambiente local, o adapter `inline` pode executar o dispatch no processo para facilitar o desenvolvimento, mas **não valida** o comportamento distribuído desenhado acima. Os testes de retry, backoff, concorrência, recuperação e idempotência devem usar Redis/BullMQ real em CI e também ser exercitados em staging.

Regras mínimas:

- chave única de deduplicação por evento, destinatário, canal e finalidade;
- estados e timestamps de cada delivery persistidos, sem tokens ou conteúdo sensível desnecessário;
- retries somente para erros transitórios, com backoff exponencial, jitter e limite de tentativas;
- dead letter e alerta após esgotamento, com procedimento de reprocessamento idempotente;
- preferências e opt-out avaliados antes da entrega, sem perder a auditoria do evento;
- adapters `push` e `email` intercambiáveis: e-mail pela Brevo, push ainda sem fornecedor;
- tokens Expo inválidos são desativados, e dados de entrega seguem retenção definida;
- oportunidades `quote_request_opportunity` são criadas na caixa interna para todos os elegíveis; canais externos podem ser agrupados, mas nenhuma invitation é omitida;
- ondas de 6h usam jobs duráveis e revalidam request/aceite/preferência/categoria antes do envio. `inline` não prova delayed job; CI/staging usam Redis/BullMQ real e relógio controlado nos testes.

### 10.2 Claims por OTP

A reivindicação de um negócio segue este contrato de segurança:

1. validar elegibilidade do usuário e do negócio;
2. gerar OTP de uso único e persistir **somente seu hash**, expiração, contador de tentativas e metadados mínimos;
3. enviar pelo canal autorizado sem registrar o OTP em logs, traces, analytics ou auditoria;
4. limitar solicitações, reenvios e verificações por identidade, negócio, IP e dispositivo quando aplicável;
5. invalidar o código após sucesso, expiração, excesso de tentativas ou substituição conforme a política;
6. concluir o vínculo em transação, com verificação de propriedade e evento de auditoria.

O fallback manual usa uma fila operacional para equipe autorizada, evidências com retenção e decisão auditável. Ele não contorna rate limits nem registra segredos. O procedimento detalhado deve ser rastreado ao PRD e às tasks de `claims`.

### 10.3 Tracking consentido e temporário

- Toda coleta exige consentimento explícito e finalidade visível; negar tracking não pode liberar coleta indireta equivalente.
- Uma sessão de tracking tem início e fim obrigatórios, escopo de participantes e expiração automática.
- Ingestão periódica valida sessão, autenticidade, freshness, precisão e limites de frequência.
- No MVP, clientes consultam a posição mais recente por **polling autenticado**; WebSocket ou outro canal realtime não é requisito inicial.
- Leitura exige autorização sobre a ordem/sessão, não apenas um papel global. O encerramento revoga o acesso à posição corrente conforme a regra do produto.
- Jobs de retenção encerram sessões expiradas e removem ou anonimizam posições históricas no prazo definido.
- Logs e métricas não contêm coordenadas brutas por padrão.

### 10.4 Pedido aberto e ondas de orçamento

```mermaid
sequenceDiagram
    actor Customer as Cliente
    participant API as apps/api
    participant DB as PostgreSQL
    participant Worker as Worker BullMQ
    participant Business as Profissional autorizado

    Customer->>API: Cria open_category com bairro e descrição
    API->>DB: Request + outbox (transação)
    API-->>Customer: Pedido aberto (48h), dados protegidos
    Worker->>DB: Consome outbox e calcula elegíveis
    Worker->>DB: Cria invitations priority/standard e histories
    Worker->>Business: Notifica priority em t0
    Worker->>DB: Agenda standard para t0+6h ou t0 sem priority
    Business->>API: Envia quote versionado do próprio negócio
    API->>DB: Quote + invitation quoted + cliente notificado
    Customer->>API: Aceita uma quote
    API->>DB: Transação fecha concorrentes, revoga acessos e libera contato/mídia
    API->>Business: Notifica seleção e dados autorizados
```

O fluxo não expõe quotes concorrentes. A prioridade é consultada pelo entitlement no instante de criação e persistida na classificação; não é recalculada no envio. A onda `standard` é cancelada quando o request é aceito/cancelado/expirado antes de `available_at`, e o worker descarta jobs obsoletos. Ações de WhatsApp/e-mail só existem depois da projeção protegida pós-aceite.

### 10.5 Catálogo opcional e carrinho WhatsApp-first

```mermaid
flowchart TD
    Profile["Perfil sem catálogo"] --> WhatsApp["WhatsApp comercial direto"]
    Quote["Categorias de orçamento"] --> OpenRequest["Pedido direto/aberto"]
    Catalog["Catálogo com preços de referência"] --> Cart["Carrinho de fornecedor único"]
    Cart --> Handoff["Mensagem WhatsApp com itens"]
    Cart --> Calculable{"Todos os itens calculáveis?"}
    Calculable -->|Sim| Internal["Pedido interno"]
    Calculable -->|Não| Handoff
```

- Perfil aprovado pode existir com zero itens; `business_quote_categories` permite matching de orçamento e o contato comercial direto não exige catálogo/pedido.
- Preço `fixed`/`from`/`range`/`on_request` é referência pública. `on_request` tem valores nulos e nunca é convertido em zero; não bloqueia appointment nem significa pagamento.
- O carrinho é efêmero no cliente (endereço da página no web, parâmetros da rota no app) e é o mesmo para marcar e pedir ([ADR 0027](docs/adr/0027-one-booking-flow-for-any-item.md)): `POST /appointments` recebe as linhas quando há item com duração e `POST /orders` quando não há; a disponibilidade é consultada por `items=id:quantidade`. O handoff monta itens/opções/quantidades/observações e usa preços conhecidos ou “a confirmar”, com fallback de cópia quando a URL exceder o limite.
- `cart_handoff` não faz POST de order, não reserva estoque/capacidade, não transita estado e não habilita review/pontos. Abrir WhatsApp não comprova envio/leitura.
- Pedido interno é endpoint separado, oferecido somente quando todos os itens/opções têm preço efetivo calculável; ele usa orders, snapshots, confirmação e review existentes.
- O servidor não persiste o texto integral da mensagem nem dados de contato do cliente nesse handoff. Ações no perfil usam somente o telefone comercial autorizado.

### 10.6 Mídia, página pública, booking e geodados

1. O cliente autorizado solicita upload; API valida finalidade/quota, cria `media_assets` pendente e devolve URL pré-assinada. O upload direto ao Spaces privado é completado e o objeto entra em processamento idempotente no worker.
2. Sharp valida e gera variantes WebP sem EXIF/GPS; somente `ready` pode ser vinculado. Publicação CDN ocorre apenas para logo/galeria de negócio `professional_plus` ativo e é revogada/purgada na expiração.
3. Busca aplica filtros obrigatórios e visibilidade antes do score; página Pro é SSR/SEO, página `unclaimed` é mínima e booking público exige login.
4. Cadastro de localização registra precisão/fonte/visibilidade; busca e matching usam centroides/bounding box/Haversine com valor neutro quando os dados são ausentes ou aproximados. Endereço/coordenada exatos nunca aparecem em projeção pública.
5. Criação de `service_request` (direct/open_category) ou publicação de promoção valida e consome exatamente 1 crédito de ação do saldo único na mesma transação, com lock/FIFO/idempotência; o contador/barra `X/5` reflete lotes e consumos sem alterar ranking. Recarga de +3 ocorre uma vez por usuário/mês-calendário UTC enquanto houver plano pago ativo, limitada ao teto 5.
6. Booking instantâneo valida slot e limites (`ends_at > now()`) na mesma transação, grava `confirmed` e libera cota ao cancelar. Passado sem baixa não bloqueia nem vira `completed`. Outbox/notificações tratam lembretes; share WhatsApp é apenas handoff pós-confirmação.
7. Expiração de plano, moderação, opt-out e retenção disparam jobs/transições auditáveis para revogar página/CDN/peso e limpar objetos, sem apagar histórico. Créditos não expiram individualmente; plano expirado apenas interrompe novas recargas, preservando saldo/histórico. Promoções sem aprovação prévia ficam na home pública até duração/limite, podendo ser pausadas/removidas por denúncia/administração; sem push.

## 11. Convenções de API e dados

### 11.1 REST e versionamento

- Recursos de negócio usam `/api/v1`; mudanças incompatíveis exigem nova versão, como `/api/v2`, e política de deprecação.
- `/api/auth/*` segue o contrato do Better Auth, e `/api/docs` publica Swagger/OpenAPI.
- Controllers são finos: parse/validação, autorização, chamada do caso de uso e serialização.
- Requests e responses usam DTOs explícitos; entidades Drizzle nunca são serializadas diretamente.
- Mudanças compatíveis devem preservar consumidores existentes, com contratos versionados e testes contra regressão.

### 11.2 Tempo, dinheiro e contatos

- Todo instante persistido usa PostgreSQL `timestamptz` e UTC na API, com serialização ISO 8601.
- Negócios possuem timezone explícito no padrão IANA, por exemplo `America/Sao_Paulo`. Regras de agenda convertem UTC para o timezone do negócio sem confundir offset fixo com timezone.
- Valores monetários usam inteiros em minor units, como `amountMinor`, acompanhados de `currency` ISO 4217. Não se usa ponto flutuante para dinheiro.
- Telefones normalizados usam E.164; máscaras são exclusivamente apresentação.
- Datas sem instante, quando existirem, usam tipos de data adequados e não devem ser convertidas implicitamente para UTC.

### 11.3 Erros, paginação e idempotência

- Toda resposta de `/api/v1` usa envelope ([ADR 0015](docs/adr/0015-api-response-envelope.md)): sucesso `{ data, meta: { requestId } }`; lista paginada `{ data: [], meta: { requestId, page: { limit, nextCursor, hasMore } } }`; erro `{ error }`. Não há `message` de sucesso. Controllers devolvem o DTO puro ou `PageResult` (`toPage()`); o `ResponseEnvelopeInterceptor` monta o envelope. `/api/auth/*` segue o contrato do Better Auth.
- Erros seguem envelope estável com `code`, `message`, `requestId` e detalhes opcionais seguros; validação de campos usa `fieldErrors` no `422`.
- Na API, regras lançam `DomainError` (sem dependência de HTTP); somente o `AllExceptionsFilter` traduz `code` em status por um mapa exaustivo. Código novo exige contrato (`apiErrorCodeSchema`), mensagem padrão e status ([ADR 0014](docs/adr/0014-api-layering-and-domain-errors.md)).
- A API diferencia de forma consistente `400`, `401`, `403`, `404`, `409`, `422`, `429` e `503`, evitando vazamento de existência de recursos quando a política exigir.
- Paginação usa `cursor`/`limit` na query e `meta.page` na resposta, com cursor opaco e ordenação estável para coleções que possam crescer ou mudar durante a navegação; não há `total` nem número de página por padrão.
- Operações mutáveis sensíveis aceitam `Idempotency-Key` com escopo bem definido, expiração e persistência do resultado quando necessário.
- Constraints únicas, transações e locking adequado sustentam idempotência no banco; somente memoização em memória não é suficiente.
- Retries de cliente não podem duplicar pedidos, claims, deliveries ou alterações financeiras de domínio.
- Swagger e os contratos Zod devem evoluir juntos, com testes que detectem divergência de serialização.

## 12. Segurança, LGPD e observabilidade

### 12.1 Segurança

- TLS nas comunicações externas e conexões privadas para dados quando suportadas pelo ambiente.
- Segredos apenas no servidor e em secret stores; nunca em `NEXT_PUBLIC_*`, constants Expo públicas, repositório ou imagens de clientes.
- Menor privilégio para banco, Redis, object storage, push, email e contas administrativas.
- CORS por allowlist, CSRF para fluxos por cookie, rate limits em autenticação, OTP, uploads, tracking e mutations sensíveis.
- RBAC mais resource ownership em todos os handlers e jobs aplicáveis.
- Uploads diretos usam URL pré-assinada curta, limite de tamanho/pixels, validação de MIME/magic bytes, nomes não previsíveis, processamento server-side e remoção universal de EXIF/GPS; nenhum binário é público antes de `ready`/autorização.
- Mídia privada só é servida por URL assinada após resource ownership; CDN público Pro é revogado na expiração. Coordenadas/endereços exatos seguem autorização de negócio/solicitação e nunca saem em DTO público, log ou página.
- Booking e recusa de negócio usam autorização por recurso, lock/exclusion, limites atômicos e rate limits/cooldown contra abuso.
- Auditoria de ações privilegiadas, claims, mudanças de vínculo, exportações e operações de suporte, com proteção contra adulteração.
- Dependências e imagens verificadas por scanning em CI; atualizações de segurança seguem o roadmap e não alteram versões fixadas silenciosamente.

### 12.2 LGPD e ciclo de vida dos dados

O sistema aplica minimização, finalidade, necessidade e transparência. O PRD e o schema devem indicar classificação e finalidade dos dados sensíveis; as tasks de implementação devem completar o inventário de tratamento.

- Consentimentos, quando essa for a base legal, são versionados, datados e revogáveis; outras bases legais devem ser registradas sem simular consentimento.
- Perfis, mídia, tracking, deliveries e auditoria possuem políticas de retenção próprias. Masters, variantes e objetos órfãos seguem lifecycle/reconciliação; expiração do Pro revoga derivados públicos, mas preserva master e histórico. Imagens não carregam EXIF/GPS; coordenadas de GPS do cliente são consentidas, efêmeras quando possível e eliminadas após uso/estado terminal, com logs sem coordenadas brutas.
- Pedido aberto usa projeção pública (iniciais, bairro, categoria, descrição, urgência e janela) e projeção protegida (nome completo, contato, endereço, coordenadas e mídia). A segunda só é liberada ao cliente e ao negócio escolhido após o aceite; convidados não escolhidos perdem o acesso.
- Notificações de oportunidade não expõem descrição livre, iniciais, bairro, endereço, mídia ou contato em tela bloqueada.
- `business_quote_categories` e preço/nota pública não contêm dados pessoais. O `cart_handoff` usa somente telefone comercial e itens; mensagem/contato do cliente não são persistidos como pedido nem enviados a outros profissionais.
- Solicitações de acesso, exportação, correção e eliminação passam por autenticação reforçada e trilha de auditoria.
- Exclusão ou anonimização respeita obrigações legais de retenção e remove cópias derivadas quando expiradas.
- Dados de produção não são copiados para local ou CI; staging usa dados sintéticos ou anonimizados.
- Logs, métricas e traces omitem senhas, OTPs, cookies, tokens, conteúdo de anexos e dados pessoais desnecessários.

### 12.3 Observabilidade

Não há fornecedor escolhido. A arquitetura exige logs estruturados, métricas, traces e alertas com `requestId`, `traceId` e identificadores não sensíveis de correlação.

- API: latência, taxa de erro, saturação, autenticação, rate limiting e health/readiness separados.
- Worker: profundidade e idade da fila, retries, dead letters, duração, falhas por adapter, atraso da outbox, fan-out/invitations por pedido aberto e pontualidade da onda de 6h.
- Banco e Redis: conexões, saturação, locks e disponibilidade, sem expor queries com dados pessoais.
- Clientes: falhas de release e métricas de estabilidade compatíveis com consentimento e minimização.
- Auditoria de segurança permanece separada de analytics de produto.

## 13. Migrations, seeds, backups e retenção

### 13.1 Migrations

- Drizzle migrations são versionadas, revisadas e testadas em CI contra PostgreSQL real.
- O schema gerado pelo Better Auth segue o fluxo de geração da ferramenta, com diffs revisados e aplicação pelo mesmo processo controlado de migrations.
- Mudanças de produção preferem expand/contract e compatibilidade com a versão anterior da aplicação durante rollout.
- A aplicação não executa migrations automaticamente em cada réplica no startup. O runner (`pnpm --filter @bora-marca/api db:migrate`, chamado por `make dev`) usa advisory lock, de modo que execuções concorrentes esperam em vez de disputar.
- Staging e produção usam um job one-shot com identidade mínima, logs sem segredos e resultado observável.
- Rollback de aplicação não implica rollback destrutivo do banco; qualquer recovery exige procedimento explícito.

### 13.2 Seeds e reset

- Seeds são determinísticos, sintéticos e restritos ao desenvolvimento local; fixtures de teste ficam no contexto de testes.
- `make db-seed` nunca faz parte de `make prod`.
- `make db-reset` exige ambiente de desenvolvimento, verificação do alvo e confirmação destrutiva; deve falhar em CI compartilhada, staging e produção.
- Nenhum seed contém dados pessoais reais ou credenciais reutilizáveis. O seed atual cria quatro usuários sintéticos `@bora-marca.test` (cliente, suporte, moderação e admin), já verificados, com a senha de `SEED_USER_PASSWORD` do `.env`; ele repete a checagem de ambiente e é idempotente por e-mail.

### 13.3 Backups e restauração

- PostgreSQL possui backups automatizados e criptografados fora de produção local, com retenção e objetivos de recuperação definidos antes do go-live.
- Restaurações são testadas periodicamente em ambiente isolado; sucesso do backup sem restore testado não é evidência suficiente.
- Redis/BullMQ não é a fonte de verdade do domínio. Eventos e deliveries necessários à recuperação permanecem no PostgreSQL conforme o desenho da outbox.
- DigitalOcean Spaces exige versionamento/proteção quando disponível, lifecycle, CORS restrito, credenciais de menor privilégio e reconciliação entre objetos e `media_assets`/`media_variants`. O restore cobre metadados e referências; objetos públicos Pro podem ser regenerados a partir do master privado se o recovery for comprovado.
- Runbooks de recuperação e responsáveis serão definidos nas tasks de deployment, sem escolher provedor agora.

## 14. Estratégia de testes e quality gates

| Camada | Objetivo mínimo |
|---|---|
| Unitários | Regras de domínio, policies, cálculos, retries classificados e transições de estado sem I/O. |
| Contrato | Schemas Zod, serialização DTO, erros, paginação e compatibilidade entre clientes e API. |
| Formulários | Bit Form com Zod em web/admin/mobile, schemas locais e mapeamento de `422`. |
| Integração | Repositórios com PostgreSQL real, migrations, transações, constraints e resource ownership. |
| Filas | Redis/BullMQ real em CI para retries, backoff, concorrência, idempotência, outbox e recuperação. |
| HTTP | Auth, RBAC, CORS/CSRF quando aplicável, validação, idempotência e erros padronizados. |
| E2E | Jornadas críticas do PRD em web/admin e fluxos mobile selecionados, incluindo deep links e exceções da matriz de paridade. |
| Pedido aberto | Matching por categoria/descendente/área, fan-out para todos os elegíveis em lotes idempotentes, invitation/ondas, fallback sem prioritário, 48h, revalidação antes do envio, projeções inicial/protegida, quotes concorrentes com um aceite, liberação e revogação de mídia/contato. Testes usam PostgreSQL e delayed jobs reais em CI/staging; DTOs provam ausência de dados proibidos na projeção inicial. |
| Catálogo opcional e carrinho | Perfil sem itens recebe orçamento por categoria e contato WhatsApp, mas não booking/carrinho interno; preço `on_request` permanece nulo e não bloqueia appointment; mensagem do carrinho contém itens/opções e preços conhecidos, tem fallback de cópia, não cria order/review/pontos; pedido interno só existe com total calculável. |
| Mídia | Upload direto assinado, MIME/magic bytes/pixels, remoção de EXIF/GPS de toda imagem, Sharp→WebP com fallback, variantes/quotas, acesso cruzado negado, URL expirada, falha/retry idempotente, CDN público só Pro e purge/retention/reconciliação testados. |
| Perfil público e ranking | Visitante só vê Pro/unclaimed mínimo, logado vê todos aprovados; filtros precedem score 30/25/15/15/10/5, reviews bayesianas, empate neutro e multiplicador `1,25` explicável; expiração revoga página/link/CDN/peso; SEO não vaza dados privados. |
| Booking instantâneo | Corrida de duas reservas, `confirmed` na mesma transação, limite 1 por staff/business e 3 global com `ends_at > now()`, passado sem baixa liberado sem `completed`, cancelar/rebook, cooldown/bloqueio, autorização e share WhatsApp sem mutação. |
| Localização e distância | `neighborhoods`/precisão/fonte/visibilidade, CEP/endereço/GPS/pin, cache/fallback, bounding box + Haversine, cobertura por raio/município, score neutro sem dados e ausência de coordenadas exatas em DTO/log/página. |
| Créditos unificados e promoções | Saldo único cap 5, free 1 inicial +1/nível 2–4, recarga única +3/mês-calendário UTC com `customer_pro`/`professional_plus` sem somar e sem expiração individual, consumo FIFO/idempotente por request ou promoção, contador/barra `X/5` acessível, selo Cliente Pro só no perfil; promoção de serviço/produto/custom sem aprovação/push, duração 7/30, 5 ativas, publicação consome crédito e falha reverte, home pública igualitária paga/gratuita sem boost/patrocínio, exceção de card gratuito com login para perfil/contato, moderação posterior e ausência de cupons/benefícios/early access. |
| Site público | Pré-renderização static-first, metadata/SEO, links para o produto, ausência de dados privilegiados e independência de cache/build. |
| Experiência e acessibilidade | Revisão visual/design contra `BRAND.md` e `DESIGN_SYSTEM.md`, conteúdo verídico, WCAG 2.2 AA manual e automatizada, larguras representativas, agenda responsiva e paridade funcional web/mobile. |
| Segurança | Acesso cruzado entre usuários/negócios, expiração de OTP, sessões revogadas e limites de tracking. |
| Operacionais | Restore de backup, migration one-shot, readiness e reprocessamento de dead letters. |

O adapter `inline` pode apoiar testes unitários e smoke local, mas não substitui nenhuma linha da categoria de filas. Os quality gates automatizáveis planejados são `build`, `lint`, `typecheck`, `test` e sua agregação por `validate`, executados de forma reproduzível na mesma toolchain fixada na fundação. A **revisão visual/design manual** é um quality gate complementar obrigatório: deve registrar conformidade com marca e design system, ausência de padrões genéricos e provas fabricadas, leitura em larguras representativas, regras responsivas da agenda e avaliação WCAG 2.2 AA. `validate` pode verificar artefatos e checklists suportados por automação, mas não se presume capaz de substituir julgamento visual ou teste manual de acessibilidade.

## 15. Limites de deployment

- API HTTP e worker são processos independentes, com configuração e escala próprias, embora compartilhem módulos de domínio.
- Site, web e admin possuem builds, variáveis públicas, caches e deployments separados. A homepage institucional `/` pertence a `apps/site`; não é adicionada à raiz de `apps/admin` nem misturada à home operacional de `apps/web`.
- A migration one-shot é coordenada com rollout compatível e nunca executada concorrentemente por cada réplica.
- `compose.prod.yaml` serve à topologia production-like com PostgreSQL, Redis, API, worker, site, web e admin; provedor, registry, rede e estratégia de rollout serão definidos posteriormente.
- Não há seed, reset ou credenciais de desenvolvimento em produção.
- Mobile segue Expo/EAS e seus canais de distribuição; mudanças server-side devem preservar versões mobile ainda suportadas.
- `trustedOrigins`, deep links, CORS, cookies e URLs públicas de site, web e admin são configurados por ambiente e validados antes do release, sem criar autenticação desnecessária no site.
- `TASK-014` deve comprovar `docker/site.Dockerfile`, a presença saudável do site na stack production-like e sua inclusão em `make prod`, além da revisão visual/design das quatro superfícies, SEO e conteúdo verídico do site, pedido aberto/ondas e privacidade progressiva, paridade funcional web/mobile, agenda responsiva e WCAG 2.2 AA. Ausência dessas evidências impede o aceite de release.
- Deploy remoto e um possível `make deploy` ficam fora do escopo até a escolha do provedor.
- Rollback de release preserva compatibilidade do schema e evita comandos destrutivos automatizados.

## 16. Rastreabilidade e decisões pendentes

### 16.1 ADRs

| Decisão | Documento |
|---|---|
| Base do monorepo, pnpm/Turborepo e separação original web/admin | [ADR 0001](docs/adr/0001-monorepo-structure.md) |
| PostgreSQL local único, filas `inline` e stack production-like | [ADR 0002](docs/adr/0002-local-infrastructure.md) |
| Bit Form + Zod em web/admin/mobile e validação backend | [ADR 0003](docs/adr/0003-form-validation.md) |
| Better Auth em API, web, admin e Expo | [ADR 0004](docs/adr/0004-authentication.md) |
| Site independente, paridade web/mobile, superfícies, `packages/brand` e qualidade de experiência | [ADR 0005](docs/adr/0005-client-surfaces-and-experience.md) |
| Pedido aberto por categoria, fan-out, privacidade progressiva e prioridade temporal do `professional_plus` | [ADR 0006](docs/adr/0006-open-category-quote-distribution.md) |
| Catálogo opcional, preços de referência e carrinho WhatsApp-first | [ADR 0007](docs/adr/0007-optional-catalog-and-whatsapp-commerce.md) |
| Spaces privado, upload direto, Sharp/WebP, variantes e CDN público restrito a Pro | [ADR 0008](docs/adr/0008-media-storage-and-upload.md) |
| Página pública Pro, visibilidade por login/claim e ranking com multiplicador explícito | [ADR 0009](docs/adr/0009-professional-public-profile-and-visibility.md) |
| Centroides, geocoding/fallback, precisão/privacidade e Haversine | [ADR 0010](docs/adr/0010-location-and-proximity.md) |
| Booking instantâneo, limites temporais e share WhatsApp sem estado | [ADR 0011](docs/adr/0011-instant-booking-and-anti-abuse.md) |
| Plano `customer_pro`, créditos de cotação, cota mensal de 5, selo e remoção de cupons/benefícios/early access — substituído pelo ADR 0013 | [ADR 0012](docs/adr/0012-customer-pro-plan-and-quote-credits.md) |
| Saldo único de créditos de ação (+3/mês pago, teto 5) e promoções profissionais na home pública | [ADR 0013](docs/adr/0013-unified-credits-and-professional-promotions.md) |

O ADR 0005 **estende** a base do ADR 0001 com o terceiro app Next.js; o ADR 0001 permanece `Accepted`, e não `Superseded`.

O processo de manutenção e o índice completo estão em [docs/adr/README.md](docs/adr/README.md).

### 16.2 Implementação por etapas

A ordem executável, dependências e critérios de aceite devem permanecer no [ROADMAP](docs/ROADMAP.md) e nas [tasks](docs/tasks/). Em particular:

- a fundação fixa Node.js LTS, pnpm, Turborepo, Expo SDK e a integração suportada entre Better Auth e NestJS;
- as fundações de clientes preservam as quatro superfícies independentes, a matriz de paridade web/mobile, os limites de `packages/brand` e as regras normativas de [docs/BRAND.md](docs/BRAND.md) e [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md);
- a implementação de formulários fixa `@lehnihon/bit-form` e valida compatibilidade em web, admin e mobile;
- as tasks de dados mantêm [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) consistente com migrations, retenção e ownership;
- as tasks de funcionalidades mantêm as regras do [PRD](PRD.md) rastreadas a APIs, telas e testes;
- [TASK-017](docs/tasks/TASK-017-open-category-quote-requests.md) entrega pedido aberto, matching (inclusive perfil sem catálogo), convites, múltiplos orçamentos e privacidade; [TASK-018](docs/tasks/TASK-018-priority-quote-waves.md) entrega as ondas `priority`/`standard` sobre planos/entitlements;
- [TASK-005](docs/tasks/TASK-005-business-catalog-discovery.md), [TASK-008](docs/tasks/TASK-008-scheduled-bookings.md) e [TASK-010](docs/tasks/TASK-010-product-orders.md) preservam catálogo opcional, preços de referência e carrinho WhatsApp-first documentados em [ADR 0007](docs/adr/0007-optional-catalog-and-whatsapp-commerce.md);
- [TASK-021](docs/tasks/TASK-021-media-pipeline.md) implementa Spaces/Sharp/WebP/variantes/revogação, [TASK-022](docs/tasks/TASK-022-location-capture-and-proximity.md) captura/precisão/Haversine, [TASK-023](docs/tasks/TASK-023-instant-booking-and-limits.md) booking instantâneo/limites/share e [TASK-024](docs/tasks/TASK-024-professional-public-profile-and-visibility.md) página pública/visibilidade/ranking;
- [TASK-026](docs/tasks/TASK-026-customer-pro-and-quote-credits-planning.md) registra o planejamento anterior (superado nos créditos pelo ADR 0013); [TASK-028](docs/tasks/TASK-028-unified-credits-and-promotions-planning.md) documenta o saldo único e promoções; [TASK-027](docs/tasks/TASK-027-quote-credit-quota-and-counter.md) implementa o motor unificado de créditos/contador e [TASK-029](docs/tasks/TASK-029-professional-promotions-and-public-home.md) as promoções e a home pública;
- [TASK-014](docs/tasks/TASK-014-production-readiness.md) reúne as evidências automatizadas e a revisão visual/design exigidas na seção 14, incluindo o site na stack, pedido aberto/ondas, mídia/perfil público/booking/geodados, créditos/Cliente Pro e os fluxos `make prod`;
- mudanças que alterem uma decisão aceita exigem novo ADR e atualização deste documento, sem reescrever o histórico.

### 16.3 Decisões deliberadamente adiadas

| Tema | Momento ou condição |
|---|---|
| Release exato do Node.js LTS e versões de toolchain | Fundação, com pin e lockfile. |
| Expo SDK e dependências nativas alinhadas | Fundação de `apps/mobile`. |
| Versão de `@lehnihon/bit-form` | Implementação dos formulários. |
| Integração concreta Better Auth/NestJS | Fundação, sem pressupor pacote comunitário não aprovado. |
| Fornecedores de email, observabilidade, hospedagem e APIs opcionais de mapas | Tasks/ADRs próprios, atrás de adapters; geocoding local/Haversine não depende deles. |
| Detalhes de CDN, lifecycle e recuperação do Spaces | Configuração de deploy das tasks 021/014, mantendo o contrato do ADR 0008. |
| Provedor de hosting, registry e deploy remoto | Após avaliação operacional; antes de qualquer `make deploy`. |
| Gateway de pagamentos | Fora da arquitetura atual; preferências de pagamento são apenas dados de domínio. |
| Anúncios | Fora do escopo; nenhuma arquitetura de ads está prevista. |
