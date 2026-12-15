# ADR 0005: Superfícies de cliente e qualidade da experiência

- **Status:** Accepted
- **Data:** 2026-12-11

## Contexto

A fundação do monorepo separou `apps/web`, `apps/admin` e `apps/mobile`, mas ainda não delimitava um site institucional público, a paridade funcional entre web e mobile nem a distribuição da identidade visual. O produto precisa apresentar sua proposta e orientar visitantes antes do acesso às jornadas operacionais, com conteúdo público eficiente, SEO e cache independentes.

Essa necessidade não deve misturar uma página pública ao backoffice protegido nem transformar a home operacional de `apps/web` em um site institucional. Também é necessário evitar dois acoplamentos: um pacote UI universal entre DOM e React Native e uma suposta paridade que copie layouts nativos literalmente para o navegador.

A proibição de publicidade do [PRD](../../PRD.md) permanece vigente. Ela não impede um site institucional que apresente o próprio Bora Marca com informações verídicas; impede anúncios, espaços patrocinados, inventário publicitário e posicionamento pago. O repositório continua `documentation-only`: esta decisão define arquitetura-alvo e não declara apps, builds, containers, comandos ou telas implementados.

## Decisão

### Superfícies independentes

A arquitetura-alvo terá **quatro aplicações voltadas a usuários** — `apps/site`, `apps/web`, `apps/admin` e `apps/mobile` — além de `apps/api` e seu worker.

`apps/site` será um **terceiro app Next.js 16 App Router independente**, além de `apps/web` e `apps/admin`, para o site institucional e de marketing do próprio produto. Ele usará Tailwind CSS v4 e shadcn/ui sobre Base UI onde forem úteis e adotará conteúdo público **static-first**, com pré-renderização e Server Components por padrão. Metadata, Open Graph, canonical URLs, `sitemap`, `robots` e dados estruturados de SEO deverão refletir somente informações reais.

A rota institucional `/` pertence a `apps/site`. No exemplo planejado, `apps/site/app/page.tsx` importa `apps/site/screens/MarketingHomeScreen.tsx`; `app/` contém somente arquivos de rota, telas completas ficam em `screens/`, e `components/`, `hooks/` e `lib/` permanecem separados. O site não terá layout autenticado, dados privilegiados ou segredos e possuirá build, variáveis públicas, cache, invalidação e deployment próprios. A homepage institucional não será colocada em `apps/admin/app/page.tsx`.

`apps/admin` continuará isolado e restrito à operação, com autenticação, autorização e deployment próprios. O site poderá conter links públicos para `apps/web`, sem compartilhar sessão ou política de cache com essa aplicação.

### Paridade entre web e mobile

`apps/web` será a **versão web responsiva das jornadas centrais de `apps/mobile`**, com paridade funcional e uso dos mesmos contratos, estados e invariantes do domínio. Paridade não significa portar literalmente componentes, navegação ou layouts nativos. A [matriz de paridade e de exceções de plataforma do PRD](../../PRD.md#915-superfícies-cliente-e-paridade) definirá as capacidades obrigatórias e as diferenças admitidas, enquanto [docs/DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md) orientará as adaptações visuais e de interação.

Permissões, SecureStore, deep links, push, câmera, áudio, localização e padrões de entrada podem exigir implementações específicas. Essas exceções precisam ser explícitas e não podem eliminar silenciosamente uma jornada central, criar autorização divergente ou alterar regras de negócio.

### Marca compartilhada sem UI universal

`packages/brand` conterá **somente design tokens de marca e assets estáticos de logo**. Site, web, admin e mobile poderão consumir formatos apropriados à plataforma, como CSS custom properties, entradas de tema Tailwind e representações JSON/TypeScript para React Native.

O pacote não conterá componentes, telas, hooks, lógica de negócio, código server-only ou segredos. Tokens compartilhados não constituem um pacote UI universal e não eliminam componentes ou decisões específicos de cada runtime. As fronteiras de `packages/contracts` e `packages/config` permanecem inalteradas.

### Experiência normativa e revisão de release

[docs/BRAND.md](../BRAND.md) e [docs/DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md) são normativos para a implementação visual. A implementação deverá:

- evitar padrões visuais genéricos de IA, templates sem relação com a marca, decoração arbitrária e animação sem propósito;
- usar conteúdo real e verificável, sem depoimentos, avaliações, parceiros, métricas, alcance, certificações ou outras provas fabricadas;
- atender WCAG 2.2 nível AA nas jornadas essenciais, incluindo teclado, leitor de tela, contraste, foco, toque, ampliação/reflow e redução de movimento;
- realizar QA visual nas larguras representativas móvel, tablet e desktop definidas pelo design system, com conteúdo longo e estados de loading, vazio, erro e sucesso;
- adaptar a agenda sem comprimir grades ilegíveis em telas estreitas: dia ou lista cronológica no mobile, visões mais amplas quando couberem no desktop, mesmas ações centrais, timezone e estado visíveis e alternativa acessível a drag-and-drop;
- registrar revisão visual/design como quality gate e como evidência de `TASK-014`, sem presumir que testes automatizados substituam avaliação manual.

Esta decisão não altera as decisões existentes de autenticação, pagamento direto, filas, tracking ou modelo de dados.

### Relação com o ADR 0001

O [ADR 0001](0001-monorepo-structure.md) permanece a decisão-base do monorepo e da separação original entre web e admin. Este ADR **estende** essa base com o terceiro app Next.js, a superfície institucional, a paridade funcional e `packages/brand`. O ADR 0001 permanece `Accepted` e **não** passa a `Superseded`.

## Alternativas consideradas

### Homepage de marketing na raiz de `apps/admin`

Colocar o site em `apps/admin/app/page.tsx` reduziria temporariamente o número de apps, mas misturaria conteúdo público e backoffice protegido no mesmo build, configuração, cache e deployment. Também ampliaria a superfície pública de uma aplicação privilegiada e contrariaria a separação anterior entre públicos e autorização. Foi rejeitada por segurança, clareza de cache e isolamento operacional.

### Homepage institucional na rota `/` de `apps/web`

Essa alternativa é tecnicamente viável e teria menor quantidade de apps, builds e containers. Foi rejeitada porque combinaria a home operacional e suas preocupações de sessão/dados com conteúdo institucional static-first, SEO, invalidação e deployment público. O custo de um app Next.js adicional é aceito para manter essas preocupações independentes e tornar explícita a navegação entre site e produto.

### Pacote UI universal para site, web, admin e mobile

Compartilhar componentes entre DOM, Base UI, Tailwind e React Native poderia reduzir duplicação visual aparente, mas acoplaria runtimes e padrões de interação antes de existir compatibilidade comprovada. Foi rejeitado. `packages/brand` compartilha somente identidade por tokens e logos; qualquer pacote UI futuro exigiria necessidade demonstrada e nova decisão.

## Consequências

### Positivas

- O site institucional obtém SEO, conteúdo static-first, cache e deployment claros sem ampliar a superfície pública do admin.
- Site, aplicação web e backoffice preservam limites de segurança, dados e autorização compreensíveis.
- Web e mobile possuem uma referência comum de paridade funcional, sem exigir interfaces pixel a pixel ou regras divergentes.
- Tokens e logos mantêm consistência de marca entre plataformas sem impor um kit UI universal.
- Requisitos visuais, conteúdo verídico, acessibilidade e QA responsivo tornam-se critérios verificáveis de implementação e release.
- O histórico do ADR 0001 é preservado, enquanto sua extensão fica explícita.

### Negativas, riscos e custos

- Um terceiro app Next.js adiciona build, configuração pública, cache, testes, Dockerfile, container production-like e deployment. Esse custo é **aceito deliberadamente** em troca dos limites de segurança, SEO, cache e operação.
- Componentes visualmente semelhantes poderão permanecer separados por plataforma; a duplicação intencional exige revisão, mas não justifica antecipar UI universal.
- Formatos diferentes de tokens precisam de testes para evitar divergências de marca e assets duplicados sem origem comum.
- A matriz de paridade e as exceções precisam ser mantidas junto às jornadas, contratos e testes para não virarem documentação ornamental.
- Revisões visuais manuais, WCAG e larguras representativas aumentam o trabalho de validação e podem bloquear release quando houver lacunas.

### Impacto na implementação e na operação

A estrutura-alvo inclui `apps/site`, `packages/brand` e `docker/site.Dockerfile`, além dos Dockerfiles de API, web e admin. No desenvolvimento local, `make dev` deverá iniciar API, site, web e admin no host após a preparação do PostgreSQL; `make mobile` continuará separado. O production-like incluirá PostgreSQL, Redis, API, worker, site, web e admin, e `make prod` deverá construir e atualizar também o site. Todos esses artefatos e targets permanecem `PLANNED`, sem arquivos de runtime criados por esta decisão.

As fundações de clientes deverão testar independência de builds e bundles, ausência de segredos e dados privilegiados no site, pré-renderização e SEO. As tasks de jornadas deverão verificar a matriz de paridade e as exceções por plataforma. `TASK-014` deverá incluir o site na stack e reunir evidências de revisão visual/design, conteúdo verídico, agenda responsiva e WCAG 2.2 AA nas quatro superfícies antes do aceite de release.

## Referências

- [ARCHITECTURE.md](../../ARCHITECTURE.md)
- [PRD.md — superfícies cliente e matriz de paridade](../../PRD.md#915-superfícies-cliente-e-paridade)
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md)
- [BRAND.md](../BRAND.md)
- [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md)
- [ROADMAP.md](../ROADMAP.md)
- [TASK-015 — Experience and brand foundation](../tasks/TASK-015-experience-and-brand-foundation.md)
- [TASK-014 — Production readiness](../tasks/TASK-014-production-readiness.md)
- [ADR 0001: Estrutura do monorepo](0001-monorepo-structure.md)
- [ADR 0002: Infraestrutura local e production-like](0002-local-infrastructure.md)
- [ADR 0003: Formulários e validação](0003-form-validation.md)
- [ADR 0004: Autenticação](0004-authentication.md)
