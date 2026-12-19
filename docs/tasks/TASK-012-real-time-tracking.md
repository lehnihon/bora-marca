---
task_id: TASK-012
title: Real-time tracking
status: in_progress
phase: PHASE-012
depends_on:
  - TASK-008
  - TASK-009
  - TASK-010
requirements:
  - FR-TRACKING-001
  - FR-TRACKING-002
  - FR-TRACKING-003
  - FR-TRACKING-004
  - FR-TRACKING-005
  - FR-TRACKING-006
  - FR-TRACKING-007
  - FR-TRACKING-008
  - FR-TRACKING-009
  - FR-ADMIN-009
  - NFR-LGPD-004
implementation_status: partial
branch_suggestion: feat/TASK-012-real-time-tracking
---

# TASK-012 — Real-time tracking

## Objetivo

Implementar acompanhamento periódico, temporário e consentido da localização do fornecedor durante deslocamentos elegíveis, com polling autenticado, encerramento imediato e retenção mínima.

## Contexto

Apesar do título histórico “Real-time tracking”, o `MVP` não depende de WebSockets nem de rastreamento contínuo. O dispositivo do fornecedor envia pontos periodicamente, com meta de 30 segundos em condições normais, e o cliente consulta a posição mais recente por polling autenticado. Após 120 segundos, o dado deve ser marcado como desatualizado.

`tracking_sessions` possui exatamente uma origem entre `appointment_id`, `service_request_id` e `order_id`. Por isso esta task depende das três tasks de contratação. A ativação `inactive -> active` ocorre na mesma transação da ação `on_the_way` e do consentimento; nenhum ponto é aceito antes disso. Somente o fornecedor é localizado, nunca o cliente.

As transições `inactive -> cancelled` e `inactive -> expired` permanecem válidas. A revogação do consentimento em `inactive` ou `active` leva a sessão a `cancelled`, registra `consent_revoked_at`, `revocation_reason` e `ended_at`, interrompe imediatamente a ingestão e limita qualquer acesso remanescente a no máximo 15 minutos.

## Dependências

- [TASK-008](TASK-008-scheduled-bookings.md): appointment `confirmed/on_the_way` e transações de estado.
- [TASK-009](TASK-009-on-demand-quotes.md): request aceito/in progress, deslocamento e chegada manual.
- [TASK-010](TASK-010-product-orders.md): order delivery em `out_for_delivery` e conclusão/cancelamento.
- `DEP-LOCATION-001`: permissões e alternativa sem mapa serão validadas; nenhum provedor de mapas está escolhido.

## Escopo

- Implementar sessões exactly-one, consentimento por sessão, ingestão e polling autorizado.
- Integrar `on_the_way`, chegada, conclusão, cancelamento, revogação e expiração nas três origens.
- Implementar coleta mobile periódica, indicação de stale data e alternativa sem localização/mapa.
- Implementar acesso excepcional de suporte, notificações, jobs de expiração e retenção.
- Testar privacidade, autorização, idempotência, estados terminais e prazos.

## Não escopo

- Implementar WebSockets, segundo plano permanente, histórico público ou monitoramento fora de contratação elegível.
- Coletar localização do cliente ou usar localização como prova única de chegada, conclusão ou pagamento.
- Escolher provedor de mapas ou exigir mapa para compreender o estado.
- Criar rotas avançadas, sistema autônomo de corridas ou compartilhamento com outros fornecedores.
- Registrar coordenadas em logs, métricas, analytics, notificações ou payload desnecessário.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 8, 9.10 e 11.5: `JOURNEY-TRACKING-001`, `FR-TRACKING-001`–`009` e estados.
- [PRD.md](../../PRD.md), seções 14, 15.2 e 15.4: eventos, retenção, frescor e degradação.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 10.3, 12, 13 e 14: consentimento, polling, retenção e testes.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.9, 5.5, 8.7 e 9.2: exactly-one, sincronização e prazos.
- [ADR 0002](../adr/0002-local-infrastructure.md): jobs reais validados fora do adapter local.
- [TASK-008](TASK-008-scheduled-bookings.md), [TASK-009](TASK-009-on-demand-quotes.md) e [TASK-010](TASK-010-product-orders.md): origens e estados integrados.
- [ROADMAP](../ROADMAP.md), `PHASE-012`: critério de saída e justificativa da dependência de appointments.

## Passos de implementação

1. - [x] `TRACKING-01` — Criar migrations/repositories para `tracking_sessions` e `tracking_points`, com exactly-one source, unique parcial por origem, consentimento, `consent_revoked_at`, `revocation_reason`, `ended_at`, `last_point_at`, expiração, `access_expires_at`, retenção, sequência/client event e índices.
2. - [ ] `TRACKING-02` — Implementar elegibilidade e ativação transacional para appointment, request e order delivery: ação `on_the_way`, participante autorizado, consentimento explícito/versionado e sessão `active` no mesmo commit.
3. - [ ] `TRACKING-03` — Implementar coleta mobile periódica somente do fornecedor, com tela contextual de finalidade/destinatários/duração/retenção, permissão revogável, tratamento de rede/bateria e sem coleta contínua em segundo plano ou antes da ativação. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._
4. - [ ] `TRACKING-04` — Implementar ingestão autenticada e idempotente com sessão `active`, janela válida, freshness, precisão, frequência-alvo de 30 segundos, faixas de coordenadas/velocidade/direção e deduplicação por `client_event_id`; revogação torna novas ingestões imediatamente inválidas.
5. - [x] `TRACKING-05` — Implementar polling da posição mais recente para cliente/participantes autorizados, com `last_point_at`, stale após 120 segundos, falha de permissão/rede e alternativa textual sem mapa; não adicionar WebSocket.
6. - [ ] `TRACKING-06` — Integrar chegada, conclusão e cancelamento das três origens à sessão na mesma transação, preservando `inactive -> cancelled/expired`; revogação em `inactive` ou `active` transiciona para `cancelled` com `consent_revoked_at`, `revocation_reason` e `ended_at`, interrompe imediatamente a ingestão, impede reabertura e limita o acesso remanescente a no máximo 15 minutos.
7. - [ ] `TRACKING-07` — Implementar jobs idempotentes para expirar sessões em 12 horas, excluir pontos precisos em até 24 horas após estado terminal e metadados sem coordenadas em até 90 dias; validar jobs com BullMQ/Redis real em CI/staging.
8. - [ ] `TRACKING-08` — Implementar acesso excepcional de suporte com caso ativo, justificativa, escopo temporal, autorização mínima e auditoria, além dos eventos `tracking.*` sem coordenadas no conteúdo.
9. - [ ] `TRACKING-09` — Criar interfaces mobile/web de consentimento, acompanhamento e encerramento com linguagem clara, equivalente textual, estado desatualizado e ações manuais independentes de GPS. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._
10. - [ ] `TRACKING-10` — Testar as três origens, ausência de pontos antes/depois da janela, revogação, acesso cruzado/suporte, replay, expiração/retenção e logs sem coordenadas; executar quality gates e atualizar docs/runbooks.

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `apps/api/src/modules/tracking/` — consentimento, sessões, ingestão, leitura e retenção.
- Integrações em `scheduling`, `service-requests` e `orders` — transações de `on_the_way`/estados terminais.
- `apps/api/src/modules/notifications/` — eventos `tracking.started`, `tracking.arrived` e `tracking.ended`.
- Jobs/consumers BullMQ — expiração e retenção com testes reais.
- `apps/api/src/modules/admin/` e `apps/api/src/modules/audit/` — acesso excepcional e trilha.
- `apps/api/src/database/` — migrations, exactly-one checks, uniques e índices de retenção.
- `apps/mobile/` — consentimento, coleta periódica do fornecedor e acompanhamento.
- `apps/web/screens/` — consulta autenticada, stale state e alternativa sem mapa.
- `packages/contracts/` — DTOs mínimos sem coordenadas em eventos/logs.
- Testes de privacidade, concorrência, retenção e HTTP/UI.

## Critérios de aceite

- [ ] `AC-01` — Antes de `on_the_way` e consentimento válido não existe ponto; toda sessão possui exatamente uma origem e cobre appointment, request e order delivery.
- [x] `AC-02` — Somente o fornecedor participante envia pontos; ingestão repetida não duplica e sessão fora de `active`/janela rejeita coordenadas.
- [x] `AC-03` — Cliente e membros autorizados usam polling autenticado, veem `last_point_at` e stale após 120 segundos; acesso cruzado é negado.
- [ ] `AC-04` — `inactive -> cancelled/expired` permanece válido; revogação em `inactive` ou `active` produz `cancelled` com `consent_revoked_at`, `revocation_reason` e `ended_at`, interrompe imediatamente a ingestão e mantém `post_terminal_location_points = 0`; `arrived`, `completed`, `cancelled` e `expired` também impedem coleta e nenhuma sessão terminal reabre.
- [ ] `AC-05` — Sessão expira em até 12 horas, qualquer acesso remanescente após revogação ou outro encerramento dura no máximo 15 minutos, pontos são excluídos em até 24 horas e metadados em até 90 dias.
- [ ] `AC-06` — Suporte exige caso ativo/justificativa/prazo e gera auditoria; coordenadas não aparecem em logs, métricas ou notificações.
- [x] `AC-07` — Falha de sinal/permissão não impede chegada/conclusão manual, e localização nunca é prova única de execução ou pagamento.
- [ ] `AC-08` — Testes das três origens, fila real, retenção, segurança e quality gates passam com evidências.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `pnpm --filter api test` — consentimento, sessões, ingestão, autorização e retenção.
- `pnpm --filter mobile test` — permissões, coleta periódica, revogação e estados de rede.
- `pnpm --filter web test` — polling, stale state e acessibilidade.
- Suíte de integração BullMQ em CI/staging — expiração, retenção, retry e replay com Redis real.
- `pnpm --filter contracts test` — DTOs e minimização de eventos.
- `make typecheck`, `make lint` e `make validate` — quality gates.
- Runner de migrations em PostgreSQL efêmero — exactly-one, uniques e índices.
- Cenários E2E para cada origem — pontos antes/depois, encerramento e acesso excepcional.

## Riscos e decisões

- **Privacidade de alto impacto:** incidente pode exigir desativação por cidade; consentimento, minimização, acesso restrito e runbook são obrigatórios.
- **Bateria/sinal/permissão:** a interface não promete precisão contínua e mostra dado antigo; falha não bloqueia a contratação.
- **Job como garantia tardia:** revogação em `inactive`/`active` gera `cancelled` com `consent_revoked_at`, `revocation_reason` e `ended_at` na transação/ação, bloqueia imediatamente a ingestão e programa acesso remanescente máximo de 15 minutos; nenhum encerramento espera retenção, e o job trata abandono e expiração.
- **Mapas não escolhidos:** uma representação textual com atualização e estado é suficiente para o aceite; provedor/map UI só por decisão posterior.
- **WebSocket prematuro:** `FR-TRACKING-010` é `R1+`; somente métricas de latência/custo/confiabilidade podem motivar nova decisão.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhuma sessão, coleta ou localização foi implementada.
- `2026-12-18` — API iniciada, com as dependências (`TASK-008`/`009`/`010`) ainda abertas: migration `0038`, sessão `active` criada no mesmo commit de `on_the_way` quando vem `trackingConsentVersion` (agendamento e pedido de serviço), envio idempotente, leitura autorizada com `stale`, revogação, encerramento junto da contratação e varredura de 12 h/pontos/metadados. Evidência: `apps/api/test/tracking.test.ts`. Faltam: telas web e mobile com o texto de consentimento, pedido com entrega (depende de `ORDER-05`), acesso de suporte, eventos `tracking.*`, testes específicos da origem agendamento e da fila real.
- `2026-12-18` — Telas no app e na web (`screens/tracking/TrackingSection.tsx`): texto de consentimento antes de "estou a caminho" (ou ir sem compartilhar), envio a cada 30 s com a tela aberta e em primeiro plano, parar de compartilhar, acompanhamento em texto com aviso de desatualizado. O app ganhou também as ações de chegada, início e conclusão do pedido para o profissional, e o Android deixou de bloquear a localização precisa (`app.json`). Sem mapa na web e no iOS (provedor não escolhido); no Android há link `geo:` para o mapa do próprio aparelho. Evidência: `mobile/test/tracking.test.tsx` e `web/test/tracking.test.tsx`; sem teste em aparelho.
- `2026-12-18` — Marcados `TRACKING-01` (sem `access_token_hash`: não há leitura por token), `TRACKING-05`, `AC-02`, `AC-03` e `AC-07`: `tracking.test.ts` (origens agendamento e pedido, envio só de quem consentiu, repetição, fora da janela, acesso cruzado, stale, conclusão manual após revogar) e `bullmq.test.ts` (expiração pela varredura com Redis real). Abertos: origem pedido com entrega (`ORDER-05`), acesso de suporte, eventos `tracking.*`, teste em aparelho, retenção na fila real e `AC-01`/`AC-04`/`AC-05`/`AC-06`/`AC-08`.

## Evidências de conclusão

Não preenchida. Serão necessários migrations, testes das três origens, consentimento, polling, acesso suporte, expiração/retenção com fila real, inspeção de logs e quality gates. Coleta só com consentimento e tela aberta; não verificada em aparelho.
