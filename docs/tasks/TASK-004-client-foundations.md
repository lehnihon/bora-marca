---
task_id: TASK-004
title: Client foundations
status: ready
phase: PHASE-004
depends_on:
  - TASK-003
  - TASK-015
  - TASK-016
  - TASK-030
requirements:
  - FR-ACCOUNT-001
  - FR-ACCOUNT-002
  - FR-ACCOUNT-004
  - FR-CLIENT-001
  - FR-CLIENT-002
  - FR-SITE-001
  - FR-SITE-002
  - FR-SITE-003
  - FR-SITE-004
  - FR-SITE-005
  - FR-SITE-006
  - NFR-A11Y-001
  - NFR-A11Y-002
implementation_status: not_started
branch_suggestion: feat/TASK-004-client-foundations
---

# TASK-004 — Client foundations

## Objetivo

Criar as fundações independentes das quatro superfícies `apps/site`, `apps/web`, `apps/admin` e `apps/mobile`, além de `packages/brand`, com identidade visual normativa, autenticação onde aplicável, UI acessível e formulários Bit Form/Zod somente onde houver formulários.

## Contexto

`apps/site`, `apps/web` e `apps/admin` são aplicações Next.js 16 independentes, com App Router, Tailwind CSS v4 e shadcn/ui sobre Base UI onde forem úteis. `apps/mobile` usa Expo e Expo Router. Nos três apps Next, `app/` contém apenas arquivos reconhecidos pelo App Router; telas completas ficam em `screens/`, com `components/`, `hooks/` e `lib/` separados. O site não compartilha sessão, cache, build ou deployment com as aplicações operacionais.

`apps/site` é público, institucional e static-first. `apps/web` é a versão web responsiva das jornadas centrais de `apps/mobile`, com paridade funcional essencial, mesmos contratos e as exceções de plataforma da matriz do PRD, sem paridade visual pixel a pixel. `apps/admin` permanece restrito ao backoffice. `packages/brand` compartilha somente tokens de marca e assets estáticos de logo derivados de [BRAND.md](../BRAND.md) e [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), que são normativos para as quatro superfícies; não é um pacote UI universal.

O pacote oficial de formulários é `@lehnihon/bit-form`, do repositório `https://gitlab.com/kenji.ccp-group/bit-form`. Sua versão e o Expo SDK serão fixados após testes de compatibilidade. Bit Form é obrigatório nos formulários de web, admin e mobile, mas o conteúdo estático do site não exige essa dependência. A validação do cliente melhora a experiência, sem substituir Zod, autorização e invariantes no backend.

## Dependências

- [TASK-003](TASK-003-database-api-auth-foundation.md): rotas de autenticação, contratos de erro, origins e políticas server-side disponíveis.
- [TASK-015](TASK-015-experience-and-brand-foundation.md): ADR 0005, identidade, assets e regras normativas de experiência concluídos antes da implementação das superfícies.
- [TASK-016](TASK-016-stacked-logo-redesign.md): histórico da assinatura tipográfica substituída.
- [TASK-030](TASK-030-brand-identity-option-04.md): masters vigentes da Opção 04 (símbolo, lockup com tagline e monochrome) para distribuição por `packages/brand`.
- [ADR 0003](../adr/0003-form-validation.md) e [ADR 0004](../adr/0004-authentication.md): decisões de formulários e clientes de autenticação.
- Versões de Expo e Bit Form serão escolhidas e fixadas nesta task, sem presumir suporte antes dos testes.

## Escopo

- Criar `apps/site`, `apps/web`, `apps/admin` e `apps/mobile` com builds, configurações e limites de bundle independentes.
- Criar `packages/brand` somente com tokens e assets estáticos de logo nos formatos necessários por plataforma, consumindo as regras de `BRAND.md` e `DESIGN_SYSTEM.md` sem componentes ou regras de negócio.
- Entregar em `apps/site` a homepage institucional `/` static-first, com `app/page.tsx` somente como rota e `screens/MarketingHomeScreen.tsx` fora de `app/`; incluir proposta de valor, descoberta local, como funciona, categorias, profissionais, confiança e pagamento direto, acesso ao aplicativo e FAQ, com CTAs para `apps/web`, `apps/mobile` e atuação profissional.
- Configurar no site metadata por página, URLs canônicas, Open Graph, `sitemap`, `robots` e assets otimizados, usando somente conteúdo real, sem publicidade, métricas, depoimentos, parceiros, selos ou outras provas sociais fabricadas.
- Implementar shells mínimos de web, admin e mobile, rotas de conta, sessão e estados de erro/carregamento acessíveis, preservando a matriz de paridade web/mobile e suas exceções.
- Configurar Better Auth clients em web/admin/mobile, cookies seguros, SecureStore e deep links; integrar Bit Form/Zod, contratos compartilhados e mapper de erros `422` somente nos formulários existentes.
- Testar os quatro runtimes, independência e segurança do site, autenticação, formulários, paridade fundacional, qualidade visual e acessibilidade nas larguras representativas.

## Não escopo

- Implementar catálogo, gestão de negócio, claims ou fluxos comerciais completos além dos shells e contratos fundacionais.
- Unificar site, web e admin em um único Next.js, colocar a homepage institucional em `apps/web` ou `apps/admin`, ou criar pacote UI universal entre DOM e React Native.
- Adicionar autenticação, backoffice, dados privados/privilegiados, publicidade ou espaços patrocinados a `apps/site`.
- Exigir Bit Form no site estático ou compartilhar schemas exclusivamente visuais por `packages/contracts`.
- Colocar telas completas dentro de `app/` ou marcar árvores inteiras como `'use client'` por conveniência.
- Armazenar tokens web em `localStorage`, segredos em variáveis públicas ou cookies web como sessão nativa genérica.
- Publicar builds mobile ou configurar deploy remoto definitivo.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 9.1 e 9.15: `FR-ACCOUNT-001`/`002`/`004`, `FR-CLIENT-001`/`002` e matriz de paridade e exceções.
- [PRD.md](../../PRD.md), seção 9.16: `FR-SITE-001`–`006` para independência, conteúdo, CTAs, static-first, SEO, acessibilidade e segurança pública.
- [PRD.md](../../PRD.md), seções 15.3 e 19: `NFR-A11Y-001`–`005`, `AC-MVP-024` e `AC-MVP-027`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 4.2–4.9, 8 e 9: quatro superfícies, `packages/brand`, organização, sessões, formulários e qualidade visual.
- [BRAND.md](../BRAND.md) e [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md): referências normativas de identidade, componentes por plataforma, responsividade, conteúdo e acessibilidade.
- [ADR 0001](../adr/0001-monorepo-structure.md): separação original de web/admin e `app/` somente para rotas.
- [ADR 0003](../adr/0003-form-validation.md): pacote oficial Bit Form, Zod e contrato `422`, sem exigência para o site estático.
- [ADR 0004](../adr/0004-authentication.md): Better Auth web/admin/Expo, cookies, SecureStore e deep links.
- [ADR 0005](../adr/0005-client-surfaces-and-experience.md): site independente, paridade web/mobile, marca compartilhada e QA de experiência.
- [TASK-003](TASK-003-database-api-auth-foundation.md), [TASK-015](TASK-015-experience-and-brand-foundation.md) e [TASK-016](TASK-016-stacked-logo-redesign.md): API/auth, experiência e assets vigentes consumidos.
- [ROADMAP](../ROADMAP.md), `PHASE-004`: entregáveis e saída.

## Passos de implementação

1. - [ ] `CLIENT-01` — Criar `packages/brand` com tokens de cor, tipografia, espaçamento e demais fundamentos previstos, além dos assets estáticos de logo derivados de `BRAND.md`/`DESIGN_SYSTEM.md`, em formatos consumíveis por cada plataforma e sem componentes, hooks ou regras de negócio.
2. - [ ] `CLIENT-02` — Criar `apps/site` como Next.js 16 independente com Tailwind v4, shadcn/ui sobre Base UI onde útil, TypeScript `strict`, Server Components por padrão e estrutura `app/` somente para arquivos do App Router, com `screens/`, `components/`, `hooks/` e `lib/` separados.
3. - [ ] `CLIENT-03` — Implementar `/` em `apps/site/app/page.tsx` importando `screens/MarketingHomeScreen.tsx`, com conteúdo institucional real, seções previstas em `FR-SITE-004`, CTAs para descobrir/contratar em web, acessar/baixar mobile e cadastrar/gerenciar atuação profissional, sem anúncios ou provas sociais fabricadas.
4. - [ ] `CLIENT-04` — Configurar no site pré-renderização static-first, assets otimizados, metadata por página, canonical URLs, Open Graph, `sitemap` e `robots`; testar indexação pública, cache/build independentes e ausência de auth, backoffice, segredos e dados privilegiados.
5. - [ ] `CLIENT-05` — Criar `apps/web` como versão web responsiva das jornadas centrais de mobile, com convenções `app/`/`screens/`, shell e rotas de conta acessíveis; integrar Better Auth client com cookies `HttpOnly`, escopo mínimo e limpeza em expiração/revogação, sem tokens em `localStorage` ou logs.
6. - [ ] `CLIENT-06` — Criar `apps/admin` como backoffice Next.js separado e restrito, com as mesmas convenções de rotas/telas, navegação e deployment próprios, Better Auth client/cookies seguros e guards server-side, sem expor funções administrativas em site, web ou mobile.
7. - [ ] `CLIENT-07` — Criar `apps/mobile` com Expo/Expo Router, fixar SDK e bibliotecas alinhadas, integrar `@better-auth/expo` e `expo-secure-store`, configurar schemes/domínios e `trustedOrigins`, e testar deep links, logout, redirect inválido e exceções nativas sem serviço Docker persistente.
8. - [ ] `CLIENT-08` — Fixar `@lehnihon/bit-form` após testes de compatibilidade e implementar formulários representativos somente em web/admin/mobile com Zod, DTOs de `packages/contracts` e schemas visuais locais; mapear `422` a campos/resumo, preservar valores não sensíveis e encaminhar `401`, `403`, `409` e `429` sem mascará-los. Máscaras sempre por `@lehnihon/bit-form/mask` e validação sempre pelo resolver Zod do bit-form, com submit no formato canônico (E.164, CEP só dígitos, minor units, ISO); bloquear no lint (`no-restricted-imports`) outras bibliotecas de formulário/máscara. Criar em web, admin e mobile o kit reutilizável de campos bit-form em `components/form/` (texto, textarea, número/valor, telefone, CEP, data, hora, select, combobox, radio group, checkbox, switch e resumo de erros), usado por todos os formulários.
9. - [ ] `CLIENT-08a` — Criar em web, admin e mobile um único cliente HTTP em `lib/api/` que desembrulha o envelope `{ data, meta }` (listas com `meta.page` por cursor, ADR 0015), converte erros em `ApiRequestError` validado por `apiErrorSchema`, centraliza `401`/`429`/`503`, envia `Idempotency-Key` nas mutações repetíveis e expõe o mapper `422 → Bit Form` usado pelo kit de formulário; telas decidem por `error.code` e não fazem fetch inline (ARCHITECTURE §9.3, ADR 0014).
10. - [ ] `CLIENT-09` — Testar builds, bundles, sessões, formulários e paridade fundacional nas quatro superfícies; executar QA visual/manual contra `BRAND.md` e `DESIGN_SYSTEM.md` nas larguras representativas e WCAG 2.2 AA com teclado, leitor de tela, foco, contraste, reflow, redução de movimento e conteúdo longo em PT-BR.
11. - [ ] `CLIENT-10` — Executar quality gates e testes de segurança/static-first/SEO, registrar versões, limitações e evidências visuais por superfície, e atualizar documentação de comandos e ambiente somente para fluxos efetivamente executados, mantendo contratos e bundles livres de código server-only e segredos.

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `apps/site/app/page.tsx` — rota `/` enxuta, sem a tela completa.
- `apps/site/screens/MarketingHomeScreen.tsx` — homepage institucional completa fora de `app/`.
- `apps/site/app/` — demais arquivos do App Router, metadata, `sitemap` e `robots`; `components/`, `hooks/` e `lib/` permanecem separados.
- `apps/web/app/` e `apps/admin/app/` — somente arquivos de rotas dos dois Next.js independentes.
- `apps/web/screens/`, `components/`, `hooks/`, `lib/` — telas e suporte da versão web responsiva.
- `apps/admin/screens/`, `components/`, `hooks/`, `lib/` — telas e suporte do backoffice restrito.
- `apps/mobile/` — Expo Router, telas, autenticação e formulários nativos.
- `packages/brand/tokens/` e `packages/brand/assets/` — somente tokens e logos estáticos oficiais.
- Clients Better Auth de web/admin/mobile — sessões específicas por runtime.
- Mappers de erro e schemas locais por app — integração Bit Form/Zod onde houver formulário.
- `packages/contracts/` — somente contratos reutilizáveis isomórficos.
- Testes de site/SEO/static-first, marca, formulário, sessão, deep link, paridade, acessibilidade e revisão visual — evidências por superfície.

## Critérios de aceite

- [ ] `AC-01` — `apps/site`, `apps/web`, `apps/admin` e `apps/mobile` possuem builds/configurações independentes; nos três apps Next, `app/` contém somente arquivos do App Router e telas completas estão em `screens/`.
- [ ] `AC-02` — `packages/brand` distribui somente tokens e assets estáticos de logo coerentes com `BRAND.md`/`DESIGN_SYSTEM.md`, sem componentes universais, hooks, regras de negócio ou segredos.
- [ ] `AC-03` — `FR-SITE-001`–`006` são atendidos: `/` é institucional, static-first e implementada por `app/page.tsx` + `screens/MarketingHomeScreen.tsx`; conteúdo e CTAs são reais, metadata/canonical/Open Graph/`sitemap`/`robots` são válidos e não há anúncios ou provas fabricadas.
- [ ] `AC-04` — `AC-MVP-024` possui evidência de site responsivo e WCAG 2.2 AA, com testes de ausência de auth/backoffice, dados privilegiados, segredos, publicidade e conteúdo/parcerias fabricados.
- [ ] `AC-05` — `FR-CLIENT-001`/`002` orientam os shells web/mobile, seus contratos e exceções explícitas de plataforma; admin permanece separado e restrito, sem funções administrativas nas superfícies de consumo.
- [ ] `AC-06` — Sessões web/admin usam cookies seguros e mobile usa SecureStore/deep links confiáveis; expiração, logout e revogação limpam o estado local, sem cookies como sessão nativa genérica.
- [ ] `AC-07` — O pacote `@lehnihon/bit-form` oficial está fixado na lockfile e validado em formulário representativo de web, admin e mobile; o site estático não recebe essa dependência sem necessidade.
- [ ] `AC-07a` — Todo formulário implementado usa máscaras de `@lehnihon/bit-form/mask` e validação pelo resolver Zod do bit-form; testes comprovam que telefone, CEP, valor e data mascarados chegam à API no formato canônico, e o lint rejeita imports de outras bibliotecas de formulário ou máscara.
- [ ] `AC-07b` — Web, admin e mobile possuem kit reutilizável de campos bit-form em `components/form/` (texto, textarea, número/valor, telefone, CEP, data, hora, select, combobox, radio group, checkbox, switch e resumo de erros), com testes de label/erro/foco/máscara e acessibilidade; formulários representativos usam somente esse kit.
- [ ] `AC-07c` — Cada superfície operacional tem um único cliente HTTP em `lib/api/` e um único mapper `422`; testes cobrem envelope válido, resposta fora do envelope e decisão por `error.code`; nenhuma tela faz fetch ou mapeamento de erro inline.
- [ ] `AC-08` — Erros `422` chegam aos campos e ao resumo sem perda de erros desconhecidos; demais status seguem fluxos próprios, DTOs não contêm campos exclusivamente visuais e a API rejeita payloads inválidos independentemente do cliente.
- [ ] `AC-09` — A revisão visual/manual contra `BRAND.md` e `DESIGN_SYSTEM.md` cobre as larguras representativas, conteúdo longo e estados previstos, sem padrões genéricos de IA; teclado, leitor de tela, contraste, foco, reflow e reduced motion atendem WCAG 2.2 AA.
- [ ] `AC-10` — Builds, lint, typecheck e testes das quatro superfícies passam, com evidências fundacionais e exceções rastreadas para `AC-MVP-027`; o aceite integral de paridade não é declarado antes de as jornadas centrais serem implementadas e verificadas.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até a conclusão desta task:

- `pnpm --filter site build` e `pnpm --filter site test` — validar pré-renderização, homepage, metadata, Open Graph, canonical URLs, `sitemap`, `robots`, CTAs e segurança pública.
- `pnpm --filter brand test` — validar formatos de tokens, integridade dos assets e ausência de componentes/código indevido.
- `pnpm --filter web build` e `pnpm --filter admin build` — validar os apps operacionais Next.js separadamente.
- `pnpm --filter mobile test` — executar testes do cliente Expo.
- `pnpm --filter web test` e `pnpm --filter admin test` — validar formulários, sessão e componentes.
- `pnpm --filter contracts test` — executar contratos e mappers compartilháveis.
- `make typecheck`, `make lint` e `make validate` — agregar quality gates.
- `make mobile` — iniciar Expo no host para smoke test manual de deep link e sessão.
- Revisão visual e WCAG 2.2 AA nas larguras representativas — registrar evidências para site, web, admin e mobile, incluindo reflow, zoom, conteúdo longo e reduced motion.
- Builds Expo/EAS definidos nesta fase — somente validação interna quando credenciais e canais estiverem disponíveis, sem release pública presumida.

## Riscos e decisões

- **Compatibilidade Bit Form:** suporte declarado não substitui testes com Next.js 16, React Native e Expo; incompatibilidade relevante exige decisão antes de adotar alternativa.
- **Vazamento server-only ou dados públicos indevidos:** contratos e mappers precisam de boundary tests, e o site deve comprovar ausência de Drizzle, Better Auth server, sessão, segredos e dados privilegiados no bundle/build.
- **Sessões entre ambientes:** cookies, CORS e deep links podem funcionar localmente e falhar em staging; configurações por ambiente devem ser explícitas.
- **Conteúdo e SEO fabricados:** metadata, CTAs e copy devem refletir somente o produto real; prova social, parceiros, métricas e disponibilidade não podem ser inventados.
- **Acessibilidade e aparência genérica:** usar shadcn/Base UI não garante WCAG nem identidade; revisão manual contra os documentos normativos continua obrigatória.
- **Paridade literal:** web/mobile compartilham capacidades e dados, não componentes ou pixels; exceções precisam ser testadas e não podem remover jornadas centrais.
- **Pacote de marca ampliado indevidamente:** semelhança visual não justifica UI universal; `packages/brand` permanece limitado a tokens e logos estáticos.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhum cliente, formulário ou integração foi implementado.
- `2026-12-11` — Escopo ampliado por `TASK-015` para quatro superfícies, `packages/brand`, site institucional static-first/SEO, paridade web/mobile e QA visual/acessível; `TASK-015` foi adicionada às dependências sem alterar o status `backlog` ou iniciar implementação.
- `2026-12-14` — `TASK-016` foi adicionada como dependência para garantir o uso do novo lockup vertical e do monograma `B!`, mantendo o status `backlog`.
- `2026-12-14` — `TASK-030` adicionada como dependência para consumir os masters vigentes da Opção 04; a referência permanece em `backlog`.
- `2026-12-14` — `TASK-003` concluída (CI verde); todas as dependências atendidas e task liberada para `ready`, sem iniciar implementação.

## Evidências de conclusão

Não preenchida. Serão necessários links para as quatro superfícies e `packages/brand`, lockfile/versões, homepage e validações static-first/SEO/segurança, testes Better Auth, deep links, Bit Form/Zod/`422`, matriz de paridade, revisão visual/WCAG e builds. Nenhum resultado está sendo antecipado.
