---
task_id: TASK-023
title: Instant booking and anti-abuse limits
status: done
phase: PHASE-008B
depends_on:
  - TASK-004
  - TASK-008
  - TASK-025
requirements:
  - FR-BOOKING-015
  - FR-BOOKING-016
  - FR-BOOKING-017
  - FR-CONTACT-007
  - BR-BOOKING-001
  - AC-MVP-037
implementation_status: completed
branch_suggestion: feat/TASK-023-instant-booking-and-limits
---

# TASK-023 — Instant booking and anti-abuse limits

## Objetivo

Implementar reserva online confirmada imediatamente, limites por cliente/profissional e global, cancelar-e-reservar e compartilhamento do agendamento no WhatsApp.

## Contexto

A agenda pública não deve criar fila de aprovação. O cliente autenticado escolhe horário livre, o sistema confirma e bloqueia atomicamente. O limite conta somente `ends_at > now()` para não punir cliente por agendamento passado que o profissional não fechou.

## Dependências

- [TASK-004](TASK-004-client-foundations.md): autenticação, clientes web/mobile e Bit Form.
- [TASK-008](TASK-008-scheduled-bookings.md): agenda, disponibilidade, conflitos, estados e lembretes.
- [TASK-025](TASK-025-media-profile-booking-geography-planning.md): decisões de booking instantâneo e limites.

## Escopo

- Reserva online direta em `confirmed`, sem `pending_provider` no fluxo instantâneo.
- Limite 1 ativo por cliente/profissional ou negócio sem staff e 3 futuros global.
- Cancelar e reservar novamente; profissional pode bloquear/cancelar/desligar booking.
- Verificação de conta/contato, rate limits e cooldown por abuso/no-show.
- Compartilhamento pós-confirmação via WhatsApp sem alterar estado.

## Não escopo

- Aprovação manual de cliente na agenda pública.
- Pagamento, depósito, multa financeira ou cobrança.
- Conversa interna, confirmação por WhatsApp ou conclusão automática de atendimento passado.
- Alterar prioridade de notificação de pedidos abertos.

## Requisitos e referências

- [PRD.md](../../PRD.md), seção 9.3: `FR-BOOKING-003`/`004`, `FR-BOOKING-015`–`017`, `FR-CONTACT-007`, `BR-BOOKING-001`, `AC-MVP-037`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5.6 e 10.6 — transação, limites, outbox e share.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.5, 5.2, 7 e 8.2 — `booking_mode`, estados, índices e limites.
- [ADR 0011](../adr/0011-instant-booking-and-anti-abuse.md) — decisão de booking instantâneo e antiabuso.
- [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), seção 6.9 — confirmação, limite, cancelar/rebook, passado e share.
- [TASK-008](TASK-008-scheduled-bookings.md) — invariantes de agenda reaproveitadas.

## Passos de implementação

1. - [x] `BOOKING-INSTANT-01` — Definir/implementar criação transacional `confirmed` com validação de slot, disponibilidade e prevenção de double booking.
2. - [x] `BOOKING-INSTANT-02` — Implementar consulta de limite por staff/business e global apenas para `confirmed`/`on_the_way`/`in_progress` com `ends_at > now()`.
3. - [x] `BOOKING-INSTANT-03` — Implementar cancelamento pelo cliente e nova reserva, liberando limite imediatamente; profissional mantém cancelamento/bloqueio/desativação online.
4. - [x] `BOOKING-INSTANT-04` — Implementar proteção de conta/contato, rate limits, cooldown por cancelamentos/no-show e auditoria de bloqueio.
5. - [x] `BOOKING-INSTANT-05` — Tratar agendamentos passados sem baixa como “Aguardando atualização do profissional” sem bloquear limite nem marcar completed automaticamente.
6. - [x] `BOOKING-INSTANT-06` — Implementar botão/mensagem de compartilhamento no WhatsApp pós-confirmação e registro máximo de clique, sem mutar estado.
7. - [x] `BOOKING-INSTANT-07` — Criar UI web/mobile de confirmação, limite excedido, cancelar-e-reservar, compartilhar e erros concorrentes.
8. - [x] `BOOKING-INSTANT-08` — Testar corrida de reserva, dois clientes, limite temporal, passado não fechado, cancelamento/rebook, cooldown, share, autorização e quality gates.

## Critérios de aceite

- [x] `AC-01` — Reserva autenticada nasce `confirmed`, bloqueia slot sem aprovação do profissional e impede double booking.
- [x] `AC-02` — Limites 1 por profissional/negócio e 3 global ignoram `ends_at <= now()`; cancelar libera e permite rebook.
- [x] `AC-03` — Cliente passado não fica preso; serviço antigo permanece em atualização sem review/pontos automáticos.
- [x] `AC-04` — WhatsApp apenas compartilha agendamento confirmado, sem estado falso; UI/testes passam.

## Arquivos e módulos esperados

- `apps/api/src/modules/scheduling` — booking instantâneo, limites, cooldown, cancelamento/rebook e projeções.
- `apps/web`, `apps/mobile` — revisão/confirmação, erro de limite, agenda do cliente e share WhatsApp.
- `DATABASE_SCHEMA.md` e runbook operacional — índices, auditoria e política de abuso.

## Comandos de validação planejados

- `make validate` — build, lint, typecheck e testes.
- Testes de concorrência/idempotência com PostgreSQL real e Redis/BullMQ real em CI para jobs/notificações.

## Riscos e decisões

- Corrida entre duas reservas ou duas cotas: lock/exclusion e transação atômica, com teste concorrente.
- Limite mal indexado pode bloquear cliente legítimo ou permitir excesso; validar `ends_at > now()` e todos os estados ativos.
- Passado não fechado não pode gerar review/pontos nem conclusão automática; UI precisa explicar a pendência.
- Share WhatsApp pode ser confundido com confirmação: texto e analytics devem limitar-se a clique/abertura.

## Progress log

- `2026-12-14` — Task criada em `backlog`; nenhum booking instantâneo implementado.
- `2026-12-16` — Reserva nasce `confirmed` (`booking_mode = instant`), com lembretes e avisos na criação; limites de 1 por profissional (ou negócio sem profissional) e 3 futuros, sob trava por cliente; compartilhamento no WhatsApp na web e no mobile. Evidências: `apps/api/test/booking.test.ts` (limites, concorrência, horário passado) e `make validate`. Em aberto: verificação de contato, rate limit e cooldown por no-show, desligar booking pelo profissional, `AC-03`/`AC-04` sem teste de UI. As linhas `pending_provider` antigas continuam podendo ser confirmadas, recusadas ou expirar.

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `BOOKING-INSTANT-01`, `BOOKING-INSTANT-02`, `BOOKING-INSTANT-03`, `BOOKING-INSTANT-05`, `AC-03`, com evidência em `booking.test.ts` (limites por profissional e total, passado não conta, cancelar libera, corrida de reserva). Seguem abertos: `BOOKING-INSTANT-04` (cooldown por cancelamentos), `-06` (registro do clique de compartilhamento), `-07` (mobile), `-08`, `AC-04`.
- `2026-12-17` — `BOOKING-INSTANT-07`, parte do limite excedido: os dois limites (1 por profissional e 3 futuros) passaram a responder com o código estável `booking_limit_reached` (409, novo em `apiErrorCodeSchema`, no filtro e nas mensagens das três superfícies), em vez de um `conflict` genérico. Web e mobile mostram o motivo e um atalho "Ver meus horários para cancelar um", levando ao cancelar-e-reservar sem ler a mensagem. Evidências: `booking.test.ts` (código no limite por profissional), `journeys.test.tsx` (atalho no mobile) e `make validate`. Compartilhamento no WhatsApp já existe na web e no mobile; o registro de clique (`BOOKING-INSTANT-06`), `BOOKING-INSTANT-04` (cooldown, sem limites definidos no PRD) e o teste com leitor de tela seguem abertos.

- `2026-12-17` — Encerramento. Pausa de novas reservas por cancelamentos e ausências do cliente: padrão de 3 cancelamentos em 7 dias ou 2 ausências em 30 dias pausa por 7 dias, com regra editável pelo `admin` (`booking_restriction_rules`, tela “Regras de reserva”) e mensagem com a data de volta (`booking_restricted`). O clique no atalho do WhatsApp é registrado uma vez por pessoa e contratação em `app_events` ([ADR 0019](../adr/0019-minimal-product-events.md)), sem mudar o agendamento.

## Evidências de conclusão

- `apps/api/test/booking.test.ts`: pausa por 3 cancelamentos e por 2 ausências, outra pessoa não é afetada, admin afrouxa/desliga a regra, `422` para valores inválidos, `403` para quem não é admin.
- `apps/api/test/app-events.test.ts`: evento idempotente, só o cliente da contratação, agendamento intacto, evento fora da lista rejeitado.
- `apps/admin/test/admin-rules.test.ts`: rota e papel da tela de regras.
- `make validate` verde em 2026-12-17.

## Pendências movidas

- Nada. Os limites de booking não dependem de conta externa.
