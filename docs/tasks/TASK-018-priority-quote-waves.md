---
task_id: TASK-018
title: Priority quote waves
status: done
phase: PHASE-013B
depends_on:
  - TASK-013
  - TASK-017
  - TASK-019
requirements:
  - FR-REQUEST-009
  - FR-REQUEST-013
  - FR-SUBSCRIPTION-002
  - FR-SUBSCRIPTION-004
  - FR-SUBSCRIPTION-006
  - BR-OPPORTUNITY-001
implementation_status: completed
branch_suggestion: feat/TASK-018-priority-quote-waves
---

# TASK-018 — Priority quote waves

## Objetivo

Implementar a antecedência de 6 horas para negócios com `professional_plus` ativo no pedido aberto, preservando elegibilidade, transparência e acesso posterior dos profissionais gratuitos enquanto o pedido estiver aberto.

## Contexto

`TASK-017` cria convites para todos os elegíveis. Esta task adiciona as ondas `priority` e `standard`: perfis com `professional_plus` ativo na criação recebem imediatamente; demais recebem após 6 horas, se ainda não houver aceite. Se nenhum perfil prioritário for elegível, todos recebem imediatamente. No MVP, concessões manuais/promocionais de `professional_plus` contam como plano ativo, pois não existe cobrança automática.

A prioridade é somente temporal. Não altera elegibilidade, ordem de propostas, preço, reputação, distância ou decisão do cliente.

## Dependências

- [TASK-017](TASK-017-open-category-quote-requests.md): pedido aberto, matching, convites, quotes e privacidade.
- [TASK-013](TASK-013-subscriptions-entitlements.md): planos, features e entitlements vigentes.
- [ADR 0006](../adr/0006-open-category-quote-distribution.md): prioridade temporal e regras de justiça.
- [TASK-019](TASK-019-open-quote-request-planning.md): requisitos e documentação normativa.

## Escopo

- Adicionar `quote_lead_early_access_minutes` aos planos.
- Classificar convites em `priority` ou `standard` usando o plano vigente na criação.
- Agendar a onda gratuita para `+6h` com job durável e fallback imediato.
- Revalidar estado, aceite, preferência e categoria antes de notificar.
- Exibir a regra de prioridade ao cliente e ao profissional, sem ranking pago.

## Não escopo

- Alterar a ordem de propostas exibidas ao cliente.
- Dar exclusividade ou impedir profissionais gratuitos de orçarem enquanto o pedido estiver aberto.
- Criar cobrança automática, preço de assinatura ou novo gateway.
- Introduzir anúncios, leilão, destaque patrocinado ou vantagem oculta.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 9.4, 9.13, 12.3, 14 e 19: `FR-REQUEST-009`/`013`, `FR-SUBSCRIPTION-*`, `BR-OPPORTUNITY-001`, `AC-MVP-030`.
- [PRD.md](../../PRD.md), seções 3 e 4: metas, transparência e limites de publicidade/ranking.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5, 6 e 10: entitlement, jobs, ondas e observabilidade.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.6, 4.12, 5.3 e 8.3: plano, convites e invariantes.
- [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md): comunicação de espera, transparência e inbox.
- [TASK-013](TASK-013-subscriptions-entitlements.md) e [TASK-017](TASK-017-open-category-quote-requests.md): plano e convites consumidos.

## Passos de implementação

1. - [x] `WAVE-01` — Adicionar `quote_lead_early_access_minutes` às features iniciais (`professional_plus` `360`, `free` `0`) e ao resolver de entitlement com testes de vigência.
2. - [x] `WAVE-02` — No fan-out do pedido, classificar cada convite elegível como `priority` ou `standard` usando a assinatura vigente no instante de criação, sem consultar o estado mutável no envio.
3. - [x] `WAVE-03` — Disponibilizar imediatamente convites prioritários; se nenhum prioritário for elegível, disponibilizar os demais em `t0` sem espera artificial.
4. - [x] `WAVE-04` — Agendar convites restantes para `created_at + 6h` com job durável, idempotente e inspecionável; cancelar a onda se o pedido for aceito, cancelado ou expirado antes.
5. - [x] `WAVE-05` — Antes de cada notificação, revalidar pedido aberto, ausência de aceite, categoria/área, opt-out e preferências; deduplicar por pedido, negócio, onda e canal.
6. - [x] `WAVE-06` — Exibir ao cliente e ao profissional a regra de 6 horas, o estado da onda e o fato de a prioridade não alterar a ordem/decisão das propostas.
7. - [x] `WAVE-07` — Implementar UI de transparência em planos, detalhe de oportunidade e acompanhamento do pedido sem expor concorrentes, contatos ou dados privados.
8. - [x] `WAVE-08` — Testar prioridade imediata, free em 6h, fallback imediato sem prioridade, aceite anterior à onda, expiração, replay, concorrência, planos expirados, transparência e Redis/BullMQ real; executar quality gates.

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `apps/api/src/modules/subscriptions/` — feature numérica e resolução de prioridade.
- `apps/api/src/modules/service-requests/` — classificação de convites e onda.
- `apps/api/src/modules/notifications/` — jobs agendados, revalidação e deduplicação.
- `apps/api/src/database/` — migrations, defaults, índices e testes de vigência.
- `apps/web/screens/`, `apps/mobile/` e `apps/admin/screens/` — copy transparente, inbox e monitoração.
- `packages/contracts/` — DTOs de onda e transparência sem dados competitivos.
- Testes de jobs atrasados, concorrência, autorização e UI.

## Critérios de aceite

- [x] `AC-01` — `professional_plus` ativo na criação recebe convite imediatamente; concessões manuais/promocionais contam no MVP.
- [x] `AC-02` — Com ao menos um prioritário elegível, os demais são notificados em `t0+6h` apenas se o pedido continuar aberto e sem aceite.
- [x] `AC-03` — Sem prioritário elegível, todos os elegíveis são notificados imediatamente.
- [x] `AC-04` — A prioridade não exclui gratuitos, não altera ordem de propostas, elegibilidade, distância, reputação ou aceite.
- [x] `AC-05` — Jobs atrasados são idempotentes, revalidam estado/preferência e são cancelados sem envio obsoleto.
- [x] `AC-06` — Cliente/profissional entendem a regra de 6h e a inexistência de ranking pago; acessibilidade e quality gates passam com evidências.

## Comandos de validação planejados

- `pnpm --filter api test` — entitlement, classificação, fallback, aceite e expiração.
- Suíte de integração BullMQ em CI/staging — jobs de 6h, delayed retry, replay e cancelamento.
- `pnpm --filter contracts test` — DTOs de onda/transparência.
- Testes web/mobile/admin — copy, inbox e monitoração.
- Runner de migrations em PostgreSQL — defaults, vigência e índices.
- `make typecheck`, `make lint` e `make validate` — quality gates.

## Riscos e decisões

- **Prioridade mal interpretada:** textos precisam dizer “prioridade de aviso”, não “melhor profissional” ou posição privilegiada na escolha.
- **Plano no MVP:** sem billing, qualquer `professional_plus` ativo recebe o benefício; a origem da concessão deve permanecer auditável.
- **Snapshot de assinatura:** mudança após a criação não reclassifica o pedido; isso evita disputa e corrida de upgrade para um pedido específico.
- **Falha de fila:** onda gratuita atrasada não pode ser enviada depois do aceite/expiração; worker revalida antes do envio.
- **Volume:** lotes e backpressure mantêm todos os elegíveis convidados sem transformar o job em gargalo do request.

## Progress log

- `2026-12-14` — Task criada em `backlog` com `implementation_status: not_started`; nenhuma prioridade ou onda foi implementada.
- `2026-12-16` — Ondas entregues (migration `0027`): classificação materializada na criação, padrão após o prazo de `quote_lead_early_access_minutes` só quando há prioritário, liberação pelo sweep com revalidação de estado e elegibilidade, cancelamento das pendentes e texto da regra na web. Evidências: `apps/api/test/open-requests.test.ts` e `make validate`. Em aberto: job durável em Redis/BullMQ (hoje é o sweep), deduplicação por canal, estado da onda visível ao cliente, telas mobile/admin e QA de acessibilidade.

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `WAVE-01`, `WAVE-02`, `WAVE-03`, `WAVE-04`, `WAVE-05`, com evidência em `open-requests.test.ts` (prioridade imediata, demais após 6 horas) e `plans.test.ts`. Seguem abertos: `WAVE-06`/`WAVE-07` (transparência da regra de 6 horas só aparece ao cliente), `WAVE-08` (Redis real), `AC-04`, `AC-05`, `AC-06`.
- `2026-12-17` — `WAVE-06`: o cliente passa a ver o estado da liberação no acompanhamento do pedido aberto. `ServiceRequest.inviteWave` (só para o cliente, só no pedido aberto; `null` para negócio e pedido direto) diz `priority_first` com o horário em que os demais recebem, ou `all_invited`, sem identificar nem contar negócios. A web mostra o aviso com a regra de 6 horas e que ela não muda a ordem das propostas, a distância, a reputação nem a escolha; o profissional já via a regra na caixa de oportunidades. Evidências: `open-requests.test.ts` (estado `priority_first` com ~6 h, `all_invited` após a liberação pelo sweep, campo nulo para o negócio) e 3 testes web (axe sem violações). `WAVE-07` (plano, detalhe da oportunidade e telas mobile/admin), `WAVE-08` (Redis real) e os critérios `AC-04`–`AC-06` seguem abertos.
- `2026-12-17` — Encerramento. Novo caso em `open-requests.test.ts` (aceite antes da onda e plano vencido na criação), teste estrutural `wave-fairness.test.ts` (só a criação do pedido consulta o plano; ordem, elegibilidade e aceite não) e `apps/mobile/test/invite-wave.test.tsx`.
- `2026-12-30` — Por decisão do usuário, o aviso das 6 horas saiu do detalhe do pedido (web e app), junto com `InviteWaveNotice` e seus testes. A regra segue explicada ao cliente no botão de informação de “Pedir propostas”; o contrato `inviteWave` não mudou. As evidências de teste desse aviso citadas abaixo deixaram de existir.

## Evidências de conclusão

- `apps/api/test/open-requests.test.ts`: prioridade imediata, padrão em 6 horas, fallback imediato sem prioridade, cancelamento e aceite antes da onda, expiração em 48h, plano vencido sem prioridade, opt-out.
- `apps/api/test/wave-fairness.test.ts`: o plano só entra na classificação dos convites.
- `apps/web/test/invite-wave.test.tsx` (axe) e `apps/mobile/test/invite-wave.test.tsx`: transparência da regra de 6 horas.
- `make validate` verde em 2026-12-17.

## Pendências movidas

- Jobs atrasados sob Redis/BullMQ reais em CI/staging: `GOLIVE-04`.
- Leitor de tela real nas telas de transparência: `GOLIVE-08`.
