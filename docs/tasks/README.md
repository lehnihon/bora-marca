# Bora Marca — Sistema de tasks

## 1. Propósito e estado

Este diretório decompõe o [ROADMAP](../ROADMAP.md) em unidades pequenas, rastreáveis e verificáveis. As fontes de comportamento são o [PRD](../../PRD.md), a [arquitetura](../../ARCHITECTURE.md), o [schema](../../DATABASE_SCHEMA.md) e os [ADRs](../adr/README.md).

Em `2026-12-22`, todas as tasks estão `done`, exceto [TASK-014](TASK-014-production-readiness.md) (`backlog`) e [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md), que reúne o que depende de produção, contas, aparelhos ou decisão do usuário. `done` aqui significa código e testes locais, não aceite de release. Comandos Make/package citados nas tasks só estão disponíveis quando listados no [README](../../README.md#7-automação).

## 2. Índice

| Task | Título | Status | Dependências | Implementação |
|---|---|---|---|---|
| [TASK-001](TASK-001-documentation-foundation.md) | Documentation foundation | `done` | Nenhuma | `completed` |
| [TASK-002](TASK-002-monorepo-foundation.md) | Monorepo foundation | `done` | `TASK-001` | `completed` |
| [TASK-003](TASK-003-database-api-auth-foundation.md) | Database, API and auth foundation | `done` | `TASK-002` | `completed` |
| [TASK-004](TASK-004-client-foundations.md) | Client foundations | `done` | `TASK-003`, `TASK-015`, `TASK-016`, `TASK-030` | `completed` |
| [TASK-005](TASK-005-business-catalog-discovery.md) | Business catalog and discovery | `done` | `TASK-003`, `TASK-004`, `TASK-020`, `TASK-021`, `TASK-022` | `completed` |
| [TASK-006](TASK-006-claimable-profiles.md) | Claimable profiles | `done` | `TASK-005`, `TASK-021` | `completed` |
| [TASK-007](TASK-007-notifications-whatsapp.md) | Notifications and WhatsApp | `done` | `TASK-005`, `TASK-006` | `completed` |
| [TASK-008](TASK-008-scheduled-bookings.md) | Scheduled bookings | `done` | `TASK-005`, `TASK-007`, `TASK-020`, `TASK-025` | `completed` |
| [TASK-009](TASK-009-on-demand-quotes.md) | On-demand quotes | `done` | `TASK-005`, `TASK-007`, `TASK-020`, `TASK-021`, `TASK-022`, `TASK-026`, `TASK-028` | `completed` |
| [TASK-010](TASK-010-product-orders.md) | Product orders | `done` | `TASK-005`, `TASK-007`, `TASK-020` | `completed` |
| [TASK-011](TASK-011-reviews-gamification.md) | Reviews and gamification | `done` | `TASK-008`, `TASK-009`, `TASK-010`, `TASK-026`, `TASK-028` | `completed` |
| [TASK-012](TASK-012-real-time-tracking.md) | Real-time tracking | `done` | `TASK-008`, `TASK-009`, `TASK-010` | `completed` |
| [TASK-013](TASK-013-subscriptions-entitlements.md) | Subscriptions and entitlements | `done` | `TASK-011`, `TASK-025`, `TASK-026`, `TASK-028` | `completed` |
| [TASK-014](TASK-014-production-readiness.md) | Production readiness | `backlog` | `TASK-001`, `TASK-002`, `TASK-003`, `TASK-004`, `TASK-005`, `TASK-006`, `TASK-007`, `TASK-008`, `TASK-009`, `TASK-010`, `TASK-011`, `TASK-012`, `TASK-013`, `TASK-015`, `TASK-016`, `TASK-017`, `TASK-018`, `TASK-019`, `TASK-020`, `TASK-021`, `TASK-022`, `TASK-023`, `TASK-024`, `TASK-025`, `TASK-026`, `TASK-027`, `TASK-028`, `TASK-029`, `TASK-030` | `partial` |
| [TASK-015](TASK-015-experience-and-brand-foundation.md) | Experience and brand foundation | `done` | `TASK-001` | `completed` |
| [TASK-016](TASK-016-stacked-logo-redesign.md) | Stacked logo redesign | `done` | `TASK-015` | `completed` |
| [TASK-017](TASK-017-open-category-quote-requests.md) | Open category quote requests | `done` | `TASK-005`, `TASK-007`, `TASK-009`, `TASK-019`, `TASK-020`, `TASK-021`, `TASK-022`, `TASK-026`, `TASK-028` | `completed` |
| [TASK-018](TASK-018-priority-quote-waves.md) | Priority quote waves | `done` | `TASK-013`, `TASK-017`, `TASK-019` | `completed` |
| [TASK-019](TASK-019-open-quote-request-planning.md) | Open quote request planning | `done` | `TASK-015`, `TASK-016` | `completed` |
| [TASK-020](TASK-020-optional-catalog-and-whatsapp-commerce-planning.md) | Optional catalog and WhatsApp commerce planning | `done` | `TASK-019` | `completed` |
| [TASK-021](TASK-021-media-pipeline.md) | Media storage and optimization pipeline | `done` | `TASK-002`, `TASK-003`, `TASK-025` | `completed` |
| [TASK-022](TASK-022-location-capture-and-proximity.md) | Location capture and proximity calculation | `done` | `TASK-002`, `TASK-003`, `TASK-025` | `completed` |
| [TASK-023](TASK-023-instant-booking-and-limits.md) | Instant booking and anti-abuse limits | `done` | `TASK-004`, `TASK-008`, `TASK-025` | `completed` |
| [TASK-024](TASK-024-professional-public-profile-and-visibility.md) | Professional public profile and visibility | `done` | `TASK-005`, `TASK-006`, `TASK-013`, `TASK-021`, `TASK-022`, `TASK-023`, `TASK-025` | `completed` |
| [TASK-025](TASK-025-media-profile-booking-geography-planning.md) | Media, public profile, booking and geography planning | `done` | `TASK-020` | `completed` |
| [TASK-026](TASK-026-customer-pro-and-quote-credits-planning.md) | Customer Pro plan and quote credits planning | `done` | `TASK-025` | `completed` |
| [TASK-027](TASK-027-quote-credit-quota-and-counter.md) | Unified action credits and counter | `done` | `TASK-009`, `TASK-011`, `TASK-013`, `TASK-017`, `TASK-026`, `TASK-028` | `completed` |
| [TASK-028](TASK-028-unified-credits-and-promotions-planning.md) | Unified credits and professional promotions planning | `done` | `TASK-026` | `completed` |
| [TASK-029](TASK-029-professional-promotions-and-public-home.md) | Professional promotions and public home | `done` | `TASK-005`, `TASK-006`, `TASK-011`, `TASK-013`, `TASK-021`, `TASK-024`, `TASK-027`, `TASK-028` | `completed` |
| [TASK-030](TASK-030-brand-identity-option-04.md) | Brand identity option 04 | `done` | `TASK-015`, `TASK-016` | `completed` |
| [TASK-031](TASK-031-api-layering-and-domain-errors.md) | API layering and domain errors | `done` | `TASK-003` | `completed` |
| [TASK-032](TASK-032-api-response-envelope.md) | API response envelope | `done` | `TASK-031` | `completed` |
| [TASK-033](TASK-033-plan-billing-abacatepay.md) | Plan billing with AbacatePay | `done` | `TASK-013` | `completed` |
| [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md) | Go-live with real accounts and end-to-end verification | `backlog` | `TASK-006`, `TASK-007`, `TASK-013`, `TASK-021`, `TASK-023`, `TASK-024`, `TASK-033` | `not_started` |
| [TASK-035](TASK-035-mobile-interface-redesign.md) | Mobile interface redesign | `done` | `TASK-004` | `completed` |
| [TASK-036](TASK-036-brand-identity-chosen-day.md) | Brand identity chosen day | `done` | `TASK-004`, `TASK-030` | `completed` |
| [TASK-037](TASK-037-site-homepage-redesign.md) | Site homepage redesign | `done` | `TASK-004`, `TASK-036` | `completed` |
| [TASK-038](TASK-038-mobile-first-app-layout.md) | Mobile-first app layout | `in_progress` | `TASK-004`, `TASK-037` | `in_progress` |
| [TASK-039](TASK-039-unified-catalog-items.md) | Unified catalog items | `done` | `TASK-005`, `TASK-010` | `done` |
| [TASK-040](TASK-040-stepped-booking-calendar.md) | Stepped booking with availability calendar | `done` | `TASK-008`, `TASK-023` | `done` |
| [TASK-041](TASK-041-alerts-inbox.md) | Alerts area with unread count in app and web | `done` | `TASK-007` | `done` |
| [TASK-042](TASK-042-expo-push.md) | Phone push notifications with Expo | `blocked` | `TASK-007` | `in_progress` |
| [TASK-043](TASK-043-notification-fixes.md) | Fix reminder date, wording and quiet hours | `done` | `TASK-041` | `done` |
| [TASK-044](TASK-044-separate-accounts.md) | Separate customer and professional accounts | `done` | `TASK-005` | `done` |
| [TASK-045](TASK-045-timed-notices.md) | Time-based notices | `done` | `TASK-043` | `done` |
| [TASK-046](TASK-046-toast-skeleton-double-submit.md) | Toast, loading skeletons and double submit protection | `done` | `TASK-004` | `done` |
| [TASK-047](TASK-047-professional-rows-and-distance.md) | Professional rows, viewer distance and UX adjustments | `done` | `TASK-046` | `done` |
| [TASK-048](TASK-048-simple-hours-and-booking-gaps.md) | Numbered steps, simple working hours and booking gaps | `done` | `TASK-047` | `done` |
| [TASK-049](TASK-049-one-flow-profile-and-details.md) | One flow for any item, redesigned profile and details | `done` | `TASK-048` | `done` |
| [TASK-050](TASK-050-level-medals-and-plan-screen.md) | Level medals, listing highlights and plan screen | `done` | `TASK-049` | `done` |
| [TASK-051](TASK-051-home-promotions-and-location-access.md) | Customer home promotions, level icons and location access | `done` | `TASK-050` | `done` |
| [TASK-052](TASK-052-professional-screens-reorganization.md) | Professional screens reorganization | `done` | `TASK-051` | `done` |
| [TASK-053](TASK-053-business-map-pin.md) | Business map pin | `in_progress` | `TASK-052` | `partial` |
| [TASK-054](TASK-054-simpler-appointment-flow.md) | Simpler appointment flow | `done` | `TASK-053` | `completed` |
| [TASK-055](TASK-055-plan-tiers-business-limit.md) | Plan tiers and business limit | `done` | `TASK-054` | `completed` |
| [TASK-056](TASK-056-plan-badge-and-showcase-profile.md) | Plan badge and showcase profile | `done` | `TASK-055` | `completed` |
| [TASK-057](TASK-057-professional-proposals-sheet.md) | Professional proposals sheet | `done` | `TASK-056` | `completed` |
| [TASK-058](TASK-058-sign-in-redesign-and-google.md) | Sign-in redesign and Google | `in_progress` | `TASK-057` | `partial` |
| [TASK-059](TASK-059-buttons-links-and-motion.md) | Buttons, links and motion | `done` | `TASK-058` | `completed` |

`TASK-007` depende também de `TASK-006` para integrar os eventos de claim sem duplicar OTP. `TASK-012` inclui `TASK-008` porque o tracking do modelo aceita appointment, service request ou order como origem. As justificativas completas estão no [ROADMAP](../ROADMAP.md#32-dependências-e-paralelismo).

## 3. Status e liberação de trabalho

| Status | Uso |
|---|---|
| `backlog` | A task ainda não foi liberada ou não cumpre a Definition of Ready. |
| `ready` | Dependências estão `done`, a Definition of Ready foi verificada e a workstream pode iniciar. |
| `in_progress` | Existe trabalho ativo, responsável definido e progress log sendo atualizado. |
| `blocked` | Há impedimento explícito, com causa, responsável e próxima ação registrados. |
| `done` | A Definition of Done foi atendida e as evidências foram verificadas. |

Transições esperadas:

- `backlog -> ready`: somente após dependências e Definition of Ready;
- `ready -> in_progress`: quando uma workstream assume a task;
- `in_progress -> blocked`: quando surge impedimento real, nunca como substituto de pausa informal;
- `blocked -> in_progress`: quando o desbloqueio e seu responsável são registrados;
- `in_progress -> done`: somente após aceite e evidências;
- `ready -> backlog` ou `in_progress -> ready`: se dependência, escopo ou prioridade for revisada, com justificativa no log;
- reabertura de `done`: exige regressão ou lacuna concreta, retorno a `in_progress`, motivo datado e atualização das evidências.

**Regra inicial aplicada:** `TASK-002` mudou para `ready` somente após `TASK-001` passar pela verificação final e ser marcada como `done`. As demais tasks continuam sujeitas às próprias dependências e à Definition of Ready.

## 4. Uma task ativa por workstream

Cada workstream pode ter no máximo uma task `in_progress`. Antes de iniciar outra, conclua, bloqueie ou devolva formalmente a atual para `ready`, sempre com registro.

- A sequência padrão do roadmap é serial, especialmente nas fundações, claims, notificações, reputação, planos e release.
- Após `TASK-005` e `TASK-007` estarem `done`, `TASK-008`, `TASK-009` e `TASK-010` podem ocupar respectivamente as workstreams `bookings`, `quotes` e `orders`, pois possuem domínios verticais distintos.
- Esse paralelismo só é permitido com contratos compartilhados, convenções de migrations e ownership de módulos comuns previamente acordados. Uma alteração comum deve ter um único dono e integração coordenada.
- Duas pessoas ou agentes editando a mesma task não constituem duas workstreams. Há sempre um responsável pela integração e pelo estado final.
- Uma dependência `blocked` impede a abertura de novas tasks dependentes; trabalho preparatório independente deve ocorrer sem alterar módulos bloqueados e sem marcar a dependente como `ready`.

## 5. Como criar uma task

1. Confirme que o escopo não duplica uma task existente e que a necessidade tem rastreabilidade ao PRD, arquitetura, schema ou ADR.
2. Copie [TEMPLATE.md](TEMPLATE.md) para `TASK-NNN-short-title.md`, usando o próximo número livre e sufixo em inglês; não reutilize IDs.
3. Substitua todos os placeholders, mantendo os metadados `task_id`, `title`, `status`, `phase`, `depends_on`, `requirements` e `implementation_status`.
4. Defina entre 5 e 10 passos pequenos, numerados e verificáveis, com checkboxes inicialmente desmarcados para trabalho futuro.
5. Ligue as dependências exatas, ADRs e seções dos documentos centrais. Registre explicitamente o não escopo, incluindo guardrails aplicáveis.
6. Adicione a task ao índice e ao roadmap na mesma alteração, inicialmente em `backlog`, salvo regra de liberação devidamente comprovada.
7. Escolha uma sugestão de branch em inglês, como `feat/TASK-NNN-short-title` ou `docs/TASK-NNN-short-title`; a sugestão não autoriza criar branch ou commit automaticamente.

O frontmatter `requirements` e a matriz do ROADMAP inventariam os requisitos **primários**, sem pretensão de exaustividade. O corpo da task pode referenciar requisitos adicionais `FR-*`, `NFR-*`, `BR-*`, `DEP-*`, `RISK-*`, `AC-MVP-*` ou `JOURNEY-*` necessários ao escopo; essas referências não precisam formar listas idênticas às do frontmatter e da matriz, mas devem preservar a rastreabilidade explícita.

Não criar subpastas `backlog/`, `ready/`, `in_progress/`, `blocked/` ou `done/`. **Tasks nunca são movidas entre pastas de status**: somente seus metadados, o índice e o roadmap mudam, mantendo links estáveis.

## 6. Como atualizar uma task

- Marque um checkbox apenas quando houver evidência correspondente; descreva resultado, comando ou artefato no progress log quando isso ajudar a verificação.
- Acrescente ao progress log entradas datadas com ações significativas, bloqueios, decisões, validações e pendências. Não apague histórico relevante nem registre trabalho aspiracional como realizado.
- Atualize `implementation_status` separadamente de `status`. Por exemplo, documentação pode estar em andamento enquanto o produto continua não implementado.
- Ao alterar status, atualize nesta mesma revisão o frontmatter da task, este índice e o foco/tabela do roadmap.
- Se escopo, dependências ou critérios mudarem, registre a justificativa e o impacto nas tasks dependentes. Não enfraqueça um critério de aceite apenas para facilitar o fechamento.
- Caminhos em “Arquivos e módulos esperados” são planejados até que os artefatos existam. Remova a indicação de planejamento somente quando a entrega correspondente for real.
- Não altere um ADR para registrar progresso. Se uma decisão durável mudar, siga o processo de novo ADR e atualização dos documentos afetados.

## 7. Como bloquear e desbloquear

Ao mudar para `blocked`, informe no progress log:

- causa objetiva e data;
- requisito, fornecedor, decisão ou task que impede o avanço;
- responsável pela próxima ação e condição mensurável de desbloqueio;
- partes do escopo que podem continuar sem violar dependências, se houver.

O desbloqueio deve citar a evidência que removeu o impedimento. Escolher um fornecedor, obter aprovação legal ou liberar uma dependência não pode ser presumido por uma nota informal.

## 8. Como fechar uma task

1. Revise todos os passos e critérios de aceite, distinguindo itens não aplicáveis devidamente justificados de trabalho pendente.
2. Execute as validações aplicáveis na toolchain e nos ambientes previstos; anexe comandos, resultados e links de evidência.
3. Para comportamento distribuído, exija testes com PostgreSQL e Redis/BullMQ reais em CI. O adapter `inline` só comprova comportamento local/visível.
4. Reconcilie PRD, arquitetura, schema, ADRs e documentação de comandos afetados. Não edite decisões históricas para esconder mudanças.
5. Atualize o [CHANGELOG](../CHANGELOG.md) apenas se houver mudança significativa de documentação, produto ou engenharia; não registre cada checkbox.
6. Preencha “Evidências de conclusão”, altere a task para `done` e sincronize este índice e o roadmap.
7. Reavalie somente as tasks diretamente dependentes contra a Definition of Ready. Dependência concluída não dispensa preparação nem disponibilidade da workstream.

## 9. Relação com ADRs, changelog e documentos centrais

- **PRD:** define o quê e por quê; IDs `FR-*`, `BR-*`, `NFR-*`, `AC-MVP-*` e `JOURNEY-*` são referências estáveis.
- **ARCHITECTURE/DATABASE_SCHEMA:** definem a solução-alvo e as invariantes; divergências encontradas durante uma task devem ser reconciliadas por mudança controlada, não ignoradas.
- **ADRs:** guardam decisões duráveis e consequências. Status `Accepted` não significa implementação concluída.
- **Tasks:** guardam sequência operacional, progresso e evidências de uma unidade de trabalho.
- **ROADMAP:** guarda prioridade, dependências e visão de release.
- **CHANGELOG:** comunica somente mudanças significativas, sem duplicar o diário detalhado das tasks.

## 10. Guardrails transversais

Nenhuma task pode introduzir publicidade, gateway/split/custódia de pagamentos, cobrança automática de assinatura no primeiro `MVP`, chat interno complexo ou tracking fora de sessão consentida. Reviews exigem origem concluída elegível; pontos exigem idempotência e estorno append-only; testes locais de notificação usam `inline`, enquanto propriedades reais de fila exigem Redis/BullMQ em CI/staging e a fila real com retries, isolamento de falhas, idempotência e inspeção é obrigatória para release de produção.
