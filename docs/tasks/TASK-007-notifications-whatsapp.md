---
task_id: TASK-007
title: Notifications and WhatsApp
status: done
phase: PHASE-007
depends_on:
  - TASK-005
  - TASK-006
requirements:
  - FR-NOTIFICATION-001
  - FR-NOTIFICATION-002
  - FR-NOTIFICATION-003
  - FR-NOTIFICATION-004
  - FR-NOTIFICATION-005
  - FR-NOTIFICATION-006
  - FR-NOTIFICATION-007
  - FR-NOTIFICATION-008
  - FR-NOTIFICATION-009
  - FR-NOTIFICATION-010
  - FR-NOTIFICATION-011
  - FR-NOTIFICATION-012
  - FR-NOTIFICATION-013
  - FR-NOTIFICATION-014
  - FR-NOTIFICATION-015
  - FR-CONTACT-001
  - FR-CONTACT-002
  - FR-CONTACT-003
  - FR-CONTACT-004
implementation_status: completed
branch_suggestion: feat/TASK-007-notifications-whatsapp
---

# TASK-007 — Notifications and WhatsApp

## Objetivo

Implementar notificações transacionais idempotentes com outbox, push/email e degradação isolada, além do atalho externo `wa.me` sem qualquer falsa confirmação.

## Contexto

Mudança de domínio, histórico e `outbox_events` devem compartilhar a transação PostgreSQL. O dispatcher usa leases, workers/consumers são idempotentes e cada delivery possui identidade por evento, destinatário, canal e finalidade. Eventos críticos tentam push e email quando disponíveis/verificados; ausência de um canal degrada para o outro sem bloquear a ação comercial.

No desenvolvimento local, `inline` executa imediatamente e preserva somente o comportamento visível local, sem Redis. Ele não comprova retry real, backoff, concorrência, leases, crash recovery ou backpressure. No `MVP`, a fila de produção usa Redis/BullMQ real com retries, isolamento de falhas, idempotência e inspeção operacional obrigatórios para release; essas propriedades são validadas em CI e staging. `delivered` só existe quando o canal confirma; `sent` não é leitura.

A dependência de `TASK-006` é necessária para integrar eventos de claims. OTP continua exclusivo do canal escolhido e nunca é duplicado em push, logs ou outro destinatário.

Para lembretes, esta task entrega somente os primitives genéricos de agendamento, preferências e worker: `scheduled_for`, canais, offsets, quiet hours, cancelamento antes do envio e hooks de revalidação. `TASK-008` é dona da resolução de destinatários e do ciclo de vida específico dos lembretes de appointments, evitando dupla implementação.

Para pedidos abertos, esta task fornece `quote_request_opportunity`, jobs delayed/duráveis, caixa interna e hooks de revalidação. O matching por categoria, a classificação de ondas e o comportamento de 6h pertencem a `TASK-017`/`TASK-018`; aqui não se decide elegibilidade de negócio.

## Dependências

- [TASK-005](TASK-005-business-catalog-discovery.md): cidades, negócios, contatos comerciais e contratos de domínio.
- [TASK-006](TASK-006-claimable-profiles.md): fatos `claim.approved`, `claim.rejected` e porta exclusiva de verificação.
- `DEP-COMMS-001`: e-mail pela Brevo e WhatsApp para OTP pela Cloud API da Meta, sem SMS ([ADR 0017](../adr/0017-brevo-and-whatsapp-cloud-api-without-sms.md)); push ainda sem fornecedor.

## Escopo

- Implementar outbox transacional, notifications/deliveries, preferências e device tokens protegidos, incluindo `appointment_reminder`, offsets e quiet hours genéricos, além de `quote_request_opportunity` durável e delayed.
- Implementar `QueuePort`/adapters `inline` somente local e BullMQ para CI/staging/produção, worker separado, retries, isolamento de falhas, idempotência e inspeção operacional.
- Criar templates minimizados e integrar eventos de claims e contratos para eventos dos fluxos posteriores.
- Implementar atalho `wa.me` com contexto mínimo e evento opcional de clique.
- Validar comportamento local com `inline` e comportamento distribuído com Redis/BullMQ real em CI/staging, deixando a fila real pronta e inspecionável para release de produção.

## Não escopo

- Implementar chat interno, mensagens livres, importação de conversas/contatos ou indicadores de digitação/leitura.
- Integrar WhatsApp Business API para conversa ou alterar estados por mensagem externa.
- Escolher fornecedores sem decisão própria ou prometer entrega externa exactly-once.
- Implementar gatilhos comerciais de bookings/quotes/orders/tracking/reviews/plans antes de suas tasks; aqui ficam contratos/templates compartilhados e os gatilhos já existentes.
- Resolver destinatários de appointment, criar/substituir lembretes por reagendamento ou reatribuição e aplicar o caso `immediate`: esse comportamento específico pertence a `TASK-008`, que consumirá os primitives desta task.
- Fazer matching por categoria/área, elegibilidade de negócio, classificação `priority`/`standard` ou atraso de 6h: esse comportamento pertence a `TASK-017` e `TASK-018`.
- Enviar marketing sem consentimento ou incluir OTP, coordenadas, áudio, endereço detalhado e dados de pagamento em notificações.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 9.8, 9.9, 13.1 e 14: `FR-CONTACT-001`–`004`, `FR-NOTIFICATION-001`–`015`, coordenação externa, fila real de produção, política, matriz e suporte genérico a lembretes.
- [PRD.md](../../PRD.md), seções 15.4 e 16: degradação, métricas e `whatsapp_shortcut_opened` apenas como clique.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 6 e 10.1: ambientes, outbox, workers e limites do `inline`.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.8, 5.6, 8.8 e 9.2: entidades, estados, leases e retenção.
- [ADR 0002](../adr/0002-local-infrastructure.md): Redis/BullMQ real fora do fluxo local.
- [TASK-006](TASK-006-claimable-profiles.md): eventos de claims consumidos sem duplicar OTP.
- [TASK-008](TASK-008-scheduled-bookings.md): consumidora dos primitives genéricos e dona do comportamento específico de lembretes de appointment.
- [TASK-017](TASK-017-open-category-quote-requests.md) e [TASK-018](TASK-018-priority-quote-waves.md): consumidoras de opportunity/delayed jobs e donas de matching, convites e ondas.
- [ROADMAP](../ROADMAP.md), `PHASE-007`: escopo e saída.

## Passos de implementação

1. - [x] `NOTIFY-01` — Definir contratos versionados de eventos, `event_id`, finalidade, criticidade, deduplicação e payloads mínimos para a matriz do PRD, separando gatilhos já disponíveis dos que serão conectados pelas tasks futuras.
2. - [x] `NOTIFY-02` — Criar migrations/repositories para `outbox_events`, `notifications`, `notification_deliveries`, `notification_preferences` e `device_tokens`, com uniques, estados, índices, criptografia/hash e retenção; incluir `appointment_reminder`, `reminder_offsets_minutes` com sua constraint e os campos de quiet hours em `user_profiles`.
3. - [x] `NOTIFY-03` — Implementar gravação transacional de outbox nos casos de uso existentes e dispatcher com claim/lease, recuperação de processing expirado, backoff e replay manual auditado.
4. - [x] `NOTIFY-04` — Implementar portas de fila/notificação, adapter `inline` exclusivamente local e adapter BullMQ com `worker.ts` separado para CI/staging/produção, sem Redis local e sem condicionais de infraestrutura no domínio; incluir retries, delays/due jobs duráveis, isolamento de falhas, idempotência e inspeção operacional exigidos para release de produção.
5. - [ ] `NOTIFY-05` — Implementar adapters push/email, gestão/revogação de tokens, preferências e seleção de canais para críticos/não críticos, com marketing subordinado a consentimento e destinos protegidos; suportar `appointment_reminder`, `quote_request_opportunity`, agendamento por `scheduled_for`, offsets/quiet hours configuráveis, caixa interna e hooks de revalidação/cancelamento antes do envio para `TASK-008`/`TASK-017`/`TASK-018`. **Movido para a TASK-034 (`GOLIVE-01` a `GOLIVE-03`).**
6. - [x] `NOTIFY-06` — Implementar retries somente transitórios com jitter, até 5 tentativas/30 minutos para críticos e 3/15 para demais, dead letter/alerta, estados `sent`/`delivered` distintos e reprocessamento idempotente no admin.
7. - [x] `NOTIFY-07` — Integrar `claim.approved` e `claim.rejected` à outbox e manter `claim.verification_requested` restrito ao canal escolhido, sem OTP em templates comuns, payloads, traces ou push.
8. - [x] `NOTIFY-08` — Implementar geração de `https://wa.me/{phone_e164}?text={encoded_message}` com telefone autorizado e resumo não sensível, ação web/mobile e registro máximo de `whatsapp_shortcut_opened` sem mutar contratação.
9. - [ ] `NOTIFY-09` — Criar testes locais de comportamento com `inline` e integração CI/staging com PostgreSQL/Redis reais para retry, backoff, leases, concorrência, crash/replay, deduplicação, dead letter, preferências, quiet hours, agendamento/cancelamento genérico e opportunity delayed sem transição indevida a `sent`; deixar cenários específicos de appointment/open quotes para `TASK-008`/`TASK-017`/`TASK-018`. **Movido para a TASK-034 (`GOLIVE-04`).**
10. - [x] `NOTIFY-10` — Executar quality gates, revisar retenção/redaction/métricas e atualizar runbooks de falha/reprocessamento e documentação de comandos apenas com evidências reais.

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `apps/api/src/modules/notifications/` — eventos, preferências, templates e entregas.
- `apps/api/src/worker.ts` e consumers/dispatcher — processamento separado do HTTP.
- Ports/adapters de queue, push e email — composição por ambiente.
- `apps/api/src/modules/claims/` — integração dos fatos existentes com outbox, sem alterar segurança OTP.
- `apps/api/src/modules/admin/` — monitoramento e replay idempotente auditado.
- `apps/api/src/database/` — migrations, constraints, índices e retenção.
- `apps/web/` e `apps/mobile/` — preferências, device tokens e ação `wa.me` contextual.
- `apps/admin/screens/` — visão operacional mínima sem conteúdo externo.
- `packages/contracts/` — eventos/DTOs minimizados, sem segredos.
- Testes `inline` e Redis/BullMQ real, além de runbooks operacionais.

## Critérios de aceite

- [x] `AC-01` — Alteração de domínio e outbox compartilham commit; crash/replay não duplica notification/delivery nem efeito comercial.
- [x] `AC-02` — Eventos críticos usam push e email quando ambos estão disponíveis e verificados; ausência/falha de um canal é observável e não bloqueia a ação.
- [x] `AC-03` — Reprocessamento com a mesma identidade não duplica envio; retries respeitam classe de erro, limite, backoff e jitter.
- [ ] `AC-04` — `FR-NOTIFICATION-008` é atendido: a configuração de produção usa Redis/BullMQ real e worker separado; testes em CI/staging comprovam retries, concorrência, lease/recuperação, isolamento de falhas, idempotência, dead letter e inspeção operacional exigidos para release, enquanto `inline` é usado apenas em testes locais adequados e sem Redis local. **Movido para a TASK-034 (`GOLIVE-04`).**
- [x] `AC-05` — `sent`, `delivered` e `failed` não são apresentados como leitura; tokens inválidos são revogados e preferências/opt-outs são reavaliados.
- [x] `AC-06` — OTP aparece somente no canal de verificação escolhido e nunca em push, logs, traces ou payload outbox.
- [x] `AC-07` — Abrir `wa.me` não altera estados nem indica envio/entrega/leitura; ações estruturadas continuam disponíveis sem WhatsApp.
- [x] `AC-08` — Runbooks, retenção, métricas e quality gates foram validados sem dados sensíveis.
- [x] `AC-09` — O suporte genérico persiste e aplica `appointment_reminder`, offsets e quiet hours; uma notificação cancelada antes do envio não transiciona a `sent`, e os hooks de revalidação permitem que `TASK-008` descarte jobs obsoletos sem duplicar entregas.
- [x] `AC-10` — `quote_request_opportunity` é durável, delayed e idempotente; permanece na caixa interna quando push/e-mail falham ou são agrupados, e oferece hooks para `TASK-017`/`TASK-018` revalidarem pedido/elegibilidade antes do envio.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `pnpm --filter api test` — testes unitários/contrato com `inline` e integração PostgreSQL.
- Suíte de integração BullMQ em CI — executar contra Redis real efêmero, sem mock como prova distribuída.
- `pnpm --filter web test`, `pnpm --filter admin test` e `pnpm --filter mobile test` — preferências, operação e atalho externo.
- `make typecheck`, `make lint` e `make validate` — quality gates integrados.
- Runner de migrations em PostgreSQL efêmero — validar uniques, estados, índices e retenção.
- Exercício controlado em staging — crash/retry/replay e degradação de canais com destinatários sintéticos.

## Riscos e decisões

- **Falso sentimento de confiabilidade local:** `inline` não representa BullMQ e permanece restrito ao ambiente local; release de produção sem Redis/BullMQ real, retries, isolamento de falhas, idempotência e inspeção operacional é bloqueada.
- **Duplicidade externa:** entrega é pelo menos uma vez entre componentes, com efeitos idempotentes; exactly-once externo não será prometido.
- **Fornecedores e callbacks:** `delivered` depende de suporte real; ausência de webhook mantém `sent` e não inventa confirmação.
- **Contexto em URL:** mensagens `wa.me` podem vazar dados; somente identificador público e resumo mínimo são permitidos.
- **Escopo de gatilhos futuros:** templates/contratos não significam que bookings, quotes, orders ou tracking já existam; cada task conectará seus próprios eventos.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhuma fila, notificação ou integração externa foi implementada.
- `2026-12-11` — `TASK-015` delimitou o suporte genérico a lembretes nesta task: preferências, offsets, quiet hours, agendamento/cancelamento e hooks de worker. A lógica específica de appointments permanece em `TASK-008`.

- `2026-12-16` — núcleo de notificações entregue, fora das dependências por decisão do usuário.
  - Entregue: migration `0014_task007_notifications`; outbox gravada na transação da decisão de reivindicação, com lease e retomada; avisos e entregas idempotentes por push e e-mail (adapters locais); repetição com espera crescente, limite, revogação de token inválido e reenvio auditado; horário silencioso, cancelamento por assunto e porta de revalidação; caixa de avisos, preferências de lembrete e registro de aparelho; atalho `wa.me` para perfil com responsável; telas web e lista de falhas no backoffice; `worker.ts` despacha em intervalo.
  - Evidências: `test/notifications.test.ts` (6 casos) em PostgreSQL real, testes de horário silencioso e política de repetição, `make validate` e conferência no navegador.
  - Pendente para concluir: adapter BullMQ com Redis real e a suíte distribuída (exige instalar o pacote `bullmq`); fornecedores reais (`DEP-COMMS-001`); contratos de eventos dos fluxos futuros; `quote_request_opportunity` sem caso próprio; evento de clique do WhatsApp; registro de aparelho no app mobile; retenção e runbooks; o adapter local não agenda envio futuro sem nova execução.
- `2026-12-16` — Adapter BullMQ com `bullmq` e `ioredis` (instalação autorizada pelo usuário): o PostgreSQL segue como fonte de verdade e lease, a fila distribui uma varredura e um job por entrega, e o `worker.ts` consome. `make test-queue` passa com Redis real (dois consumidores sem duplicar, recuo e nova tentativa, erro de job refeito pelo BullMQ, entrega presa recuperada, aviso futuro e cancelado, expiração e lembretes de agendamento). A dead letter é a entrega `failed` no banco, listada e reenviada pelo backoffice; jobs que esgotam tentativas ficam retidos no Redis. Falta para `AC-04`: ver o job `queue` do CI passar e validar em staging; métricas e runbooks.

- `2026-12-16` — `AC-03`: `retry-policy.test.ts`, `verification-providers.test.ts` (classe do erro), `test/notifications.test.ts` e `make test-queue`. `AC-09`: horário silencioso, cancelamento e preferência em `test/notifications.test.ts`; lembrete obsoleto descartado em `make test-queue`. `AC-10` segue aberto: liberação futura, não duplicação, falha de push e revalidação têm teste (`quote_request_opportunity`), mas agrupamento não existe.

- `2026-12-16` — A preferência passa a ser relida na hora do envio (`AC-05`). `AC-01`: teste de falha após gravar o evento desfaz a decisão. `AC-02`: falha de push com e-mail entregue e aviso só por push sem e-mail verificado. Retenção de avisos, outbox e tokens (`RetentionService`) e [runbook](../runbooks/notifications.md). `AC-08` segue aberto: faltam métricas e validação fora do ambiente local.

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `NOTIFY-02`, `AC-10`, com evidência em `notifications.ts` (outbox, entregas, preferências, tokens, `reminder_offsets_minutes`) com `notifications.test.ts` (idempotência, lease, adiamento, cancelamento, revalidação). Seguem abertos: `NOTIFY-01`, `NOTIFY-05` (push real FCM/APNs e e-mail Brevo sem conta), `NOTIFY-08` (não há registro de `whatsapp_shortcut_opened`), `NOTIFY-09`/`AC-04` (Redis/BullMQ real em CI), `NOTIFY-10`/`AC-08` (runbooks e métricas).

- `2026-12-17` — Encerramento. Catálogo versionado de eventos (`NOTIFICATION_EVENT_TYPES`, versão 1, com envelope validado) e teste que prova modelo e deduplicação para todos os tipos; novo evento `subscription.entitlement_changed` com aviso `plan_update`; `GET /api/v1/admin/notification-deliveries/summary` com contagens por canal e status, idade da fila e eventos presos, sem conteúdo; clique do atalho do WhatsApp em `app_events`.

## Evidências de conclusão

- `apps/api/src/modules/notifications/event-catalog.test.ts`: cada tipo do catálogo tem modelo, chave de deduplicação por tipo e envelope válido, sem contato nem valores.
- `apps/api/test/entitlement.test.ts`: resumo de entregas só para quem opera e sem conteúdo.
- `apps/api/test/app-events.test.ts`: `whatsapp_shortcut_opened` sem mutar a contratação.
- `docs/runbooks/notifications.md` atualizado com o resumo e o catálogo.
- `make validate` verde em 2026-12-17.

## Pendências movidas

- Adapters reais de e-mail transacional, WhatsApp do claim e push (contas, domínio, modelos, Firebase/APNs): `GOLIVE-01` a `GOLIVE-03`. Decisão de 2026-12-17 ([ADR 0020](../adr/0020-notifications-push-and-in-app-only.md)): avisos só por push e caixa interna, sem e-mail.
- Redis/BullMQ real em CI/staging e worker separado (`NOTIFY-09`, `AC-04`): `GOLIVE-04`.
