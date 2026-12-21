---
task_id: TASK-008
title: Scheduled bookings
status: in_progress
phase: PHASE-008
depends_on:
  - TASK-005
  - TASK-007
  - TASK-020
  - TASK-025
requirements:
  - FR-BOOKING-001
  - FR-BOOKING-002
  - FR-BOOKING-003
  - FR-BOOKING-004
  - FR-BOOKING-005
  - FR-BOOKING-006
  - FR-BOOKING-007
  - FR-BOOKING-008
  - FR-BOOKING-009
  - FR-BOOKING-010
  - FR-BOOKING-011
  - FR-BOOKING-012
  - FR-BOOKING-013
  - FR-BOOKING-014
  - FR-CATALOG-011
  - BR-PRICE-001
  - FR-NOTIFICATION-009
  - FR-NOTIFICATION-010
  - FR-NOTIFICATION-011
  - FR-NOTIFICATION-012
  - FR-NOTIFICATION-013
  - FR-NOTIFICATION-014
  - FR-NOTIFICATION-015
  - FR-PAYMENT-001
  - FR-PAYMENT-002
  - FR-PAYMENT-003
  - FR-PAYMENT-004
implementation_status: in_progress
branch_suggestion: feat/TASK-008-scheduled-bookings
---

# TASK-008 — Scheduled bookings

## Objetivo

Implementar agendamento de um serviço com disponibilidade, equipe, prevenção atômica de conflito, ciclo de vida completo, snapshots, pagamento direto apenas declarativo, agenda profissional operacional e lembretes confiáveis para cliente e profissional.

## Contexto

Um appointment possui exatamente um serviço e usa intervalo UTC `[starts_at, ends_at)` com duração e buffer. `TASK-023` implementa o booking online padrão, que nasce `confirmed` na mesma transação, sem aprovação do profissional, e seus limites antiabuso; `pending_provider`/`manual_optional` permanece neste fluxo base apenas como opção manual/legada, bloqueia capacidade e expira no menor entre 24 horas e o início. Reagendamento usa proposta separada e preserva o original até aceite; cancelar-e-reservar continua disponível. Toda transição registra ator, motivo, timestamp e histórico append-only.

A prevenção de double booking combina locks e verificações transacionais em todos os caminhos de escrita; `btree_gist`/exclusion constraints são barreira adicional planejada quando disponível. O estado `on_the_way` existe na máquina de appointment, mas consentimento, sessão e pontos de localização só serão integrados em `TASK-012`.

A agenda usa as mesmas regras de disponibilidade e conflito, sem criar um calendário paralelo. Preço é referência opcional: `fixed`, `from`, `range` ou `on_request`; preço ausente/sob consulta não bloqueia o appointment e é combinado/pago fora da plataforma. Os lembretes consomem os primitives genéricos de `TASK-007`; esta task é dona dos destinatários, offsets, cancelamento/substituição e revalidação específicos de appointments. A apresentação segue [BRAND.md](../BRAND.md) e [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md), com alternativa acessível de dia/lista e status que não dependem só de cor.

## Dependências

- [TASK-005](TASK-005-business-catalog-discovery.md): negócios elegíveis, serviços, staff, locations, preços de referência e disponibilidade-base.
- [TASK-007](TASK-007-notifications-whatsapp.md): outbox, eventos críticos, worker, preferências, agendamento genérico, quiet hours, hooks de revalidação e testes reais de fila.
- [TASK-020](TASK-020-optional-catalog-and-whatsapp-commerce-planning.md): política de preço de referência e catálogo opcional.
- [TASK-025](TASK-025-media-profile-booking-geography-planning.md): decisões de booking instantâneo, estados e limites; a implementação do fluxo público e das cotas pertence a `TASK-023`.
- Disponibilidade de `btree_gist` será verificada no ambiente; o protocolo transacional é obrigatório com ou sem extensão.

## Escopo

- Implementar geração de slots, reserva base, expiração opcional e prevenção de conflitos.
- Implementar máquina de estados, cancelamento, `no_show`, conclusão/contestação e reagendamento; o booking instantâneo/limites/share público é integrado por `TASK-023`.
- Persistir snapshots de preço de referência/faixa/nota e acordo direto de pagamento sem instrumentos financeiros; `on_request` nunca vira zero.
- Criar jornadas web/mobile do cliente e fornecedor, incluindo agenda `day`/`week` com navegação `month`, escopos `my_agenda`/`business_agenda`, filtros, indicadores e ações acessíveis.
- Implementar bloqueios de disponibilidade sem ocultar/cancelar appointments existentes e reatribuição de staff com nova prevenção de conflito e avisos às partes afetadas.
- Implementar lembretes 24h/1h e `immediate`, destinatários/fallback, preferências, quiet hours, deduplicação, cancelamento/substituição e revalidação no worker.
- Testar concorrência, tempo, ownership, idempotência, acessibilidade visual e integração assíncrona.

## Não escopo

- Implementar múltiplos serviços por appointment ou carrinho de serviços.
- Implementar tracking, reviews, pontos ou benefícios; eles pertencem a tasks posteriores.
- Processar pagamentos, armazenar Pix/QR/comprovante/cartão, aplicar multa ou declarar pagamento verificado.
- Criar chat para negociação ou substituir estados estruturados pelo WhatsApp.
- Suportar turnos cruzando meia-noite sem dividi-los ou usar WebSockets para atualização.
- Sincronizar Google/Apple Calendar, oferecer Web Push ou permitir bloqueio que oculte/cancele silenciosamente uma reserva existente.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 8, 9.2, 9.3 e 11.1: `JOURNEY-BOOKING-001`, `FR-BOOKING-001`–`014`, `FR-CATALOG-011`, estados e agenda profissional.
- [PRD.md](../../PRD.md), seções 9.7 e 13.2: `FR-PAYMENT-001`–`005`, `BR-PRICE-001` e pagamento direto.
- [ADR 0007](../adr/0007-optional-catalog-and-whatsapp-commerce.md): preço de referência não bloqueia booking.
- [ADR 0011](../adr/0011-instant-booking-and-anti-abuse.md): booking instantâneo, limites temporais e passado sem baixa; integração pública em `TASK-023`.
- [PRD.md](../../PRD.md), seções 9.9 e 14: `FR-NOTIFICATION-009`–`015`, eventos `appointment.*` e ciclo de vida dos lembretes.
- [PRD.md](../../PRD.md), seção 19: `AC-MVP-025` e `AC-MVP-026`.
- [BRAND.md](../BRAND.md) e [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md): regras normativas para agenda responsiva e acessível.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 10, 11 e 14: tempo, idempotência e testes.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.5, 5.2, 8.2 e 10.3: entidades, locks, exclusion constraints e casos obrigatórios.
- [ADR 0002](../adr/0002-local-infrastructure.md): jobs com Redis/BullMQ real e limites do `inline`.
- [ADR 0003](../adr/0003-form-validation.md): formulários de reserva e gestão com Zod.
- [TASK-005](TASK-005-business-catalog-discovery.md) e [TASK-007](TASK-007-notifications-whatsapp.md): catálogo e notificações consumidos.
- [ROADMAP](../ROADMAP.md), `PHASE-008`: critério de saída.

## Passos de implementação

1. - [x] `BOOKING-01` — Criar migrations/repositories para appointments, propostas de reagendamento e histórico, com FKs/snapshots, idempotency keys, `version`, índices e constraints temporais; usar nos contratos e no enum canônico `direct_payment_method` somente `pix`, `cash`, `provider_card_machine` e `other_direct`.
2. - [x] `BOOKING-02` — Implementar geração de slots por duração, buffer, expediente, exceções, staff/location e timezone IANA, rejeitando horário passado e validando cidade/negócio/item elegíveis.
3. - [x] `BOOKING-03` — Implementar criação e atribuição de staff em transação com lock de staff ou negócio, checagem de sobreposição nos estados `pending_provider`, `confirmed`, `on_the_way` e `in_progress`; avaliar/adicionar `btree_gist` e exclusion constraints parciais sem depender apenas de índice B-tree.
4. - [x] `BOOKING-04` — Implementar `pending_provider`, confirmação, recusa, cancelamento, expiração, `on_the_way`, `in_progress`, `completed` e `no_show`, com autorização, motivo/ator, histórico e outbox na mesma transação.
5. - [x] `BOOKING-05` — Implementar job idempotente de expiração no menor entre 24 horas e `starts_at`, liberando capacidade e notificando sem duplicar; testar com fila real em CI e somente comportamento local com `inline`.
6. - [x] `BOOKING-06` — Implementar propostas de reagendamento com no máximo uma `pending`, original bloqueante até aceite e substituição transacional após nova checagem de conflito, validade e autorização.
7. - [x] `BOOKING-07` — Implementar snapshots de item, duração, staff, tipo/faixa/nota de preço, política e endereço, além de método/status direto com `reported_by`/`reported_at`; `on_request` mantém valores nulos e não altera execução, sem guardar dado financeiro sensível.
8. - [ ] `BOOKING-08` — Criar seleção/revisão/gestão com Bit Form/Zod e agenda web/mobile: preço fixo/faixa/sob consulta com aviso de pagamento externo, visões `day`/`week`, navegação `month`, escopos/filtros, pendências/reagendamento/conflito, ações por permissão, bloqueios, reatribuição, dia/lista mobile, teclado/leitor de tela e status não dependentes de cor. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._
9. - [x] `BOOKING-09` — Implementar lembretes específicos de appointment consumindo `TASK-007`: defaults 24h/1h e `immediate` único dentro de 1h, resolução cliente/staff/owner-manager com fallback, canais/offsets/quiet hours, identidade completa de deduplicação, cancelamento em estado terminal, substituição em reagendamento, transferência em reatribuição e revalidação de estado/horário/staff no worker antes de cada envio, sem envio após início e com até 3 retries transitórios em 15 minutos.
10. - [ ] `BOOKING-10` — Testar criação/confirmação/reagendamento/reatribuição simultâneos, `[start,end)`, virada de data/DST, bloqueios sobre reservas, escopos/filtros da agenda, lembretes 24h/1h/`immediate`, quiet hours, cancelamento/substituição/stale jobs, retries HTTP/BullMQ reais, disputa/reversão, acesso cruzado, responsividade e WCAG; executar quality gates e atualizar docs com evidências.

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `apps/api/src/modules/scheduling/` — slots, appointments, agenda por intervalo, bloqueios, conflitos, expiração, reagendamento e reatribuição.
- `apps/api/src/modules/notifications/` — eventos `appointment.*`, destinatários e ciclo de vida dos lembretes sobre os primitives de `TASK-007`.
- `apps/api/src/database/` — migrations, constraints, índices de agenda/lembretes, preferências e extensão condicionada.
- `apps/web/screens/` e `apps/mobile/` — reserva, revisão, acompanhamento e agenda profissional responsiva/acessível.
- Área de fornecedor em web/mobile — confirmação, `my_agenda`/`business_agenda`, bloqueios, staff e execução.
- `apps/admin/screens/` — correção excepcional/disputa auditada quando aplicável.
- `packages/contracts/` — DTOs de slots, reserva, transições e erros.
- Jobs e testes de fila real — expiração/lembretes sem prova baseada só em `inline`.

## Critérios de aceite

- [x] `AC-01` — Dois pedidos simultâneos para o mesmo staff ou capacidade geral não criam double booking; todos os caminhos de escrita seguem o mesmo protocolo.
- [x] `AC-02` — Slots respeitam duração, buffer, regras/exceções, staff, timezone e passado; intervalos adjacentes não conflitam indevidamente.
- [x] `AC-03` — O fluxo manual `pending_provider` bloqueia e expira no prazo correto, com job/retry idempotente e histórico consistente; o fluxo público padrão é validado como `confirmed` em `TASK-023`.
- [x] `AC-04` — Reagendamento preserva o original até aceite e nunca cria sobreposição; repetição da mesma solicitação não duplica efeito.
- [x] `AC-05` — Snapshots não mudam com catálogo posterior, e toda transição registra ator/motivo/data com autorização por recurso.
- [x] `AC-06` — Migrations e contracts usam o mesmo enum canônico `direct_payment_method` com `pix`, `cash`, `provider_card_machine` e `other_direct`, sem gateway ou dados sensíveis; `reported_paid` identifica declarante e não é verificação financeira.
- [x] `AC-07` — Notificações críticas e lembretes são deduplicados, e falha de canal não impede consultar/cancelar/atualizar o appointment.
- [ ] `AC-08` — Testes PostgreSQL, fila real, HTTP, UI e quality gates passam antes do fechamento.
- [ ] `AC-09` — `AC-MVP-025` é atendido: a agenda opera dia/semana e navega por mês com escopos/filtros autorizados, timezone/DST e acessibilidade; bloqueios não ocultam/cancelam appointments existentes e reatribuição valida conflito e avisa as partes afetadas. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._
- [x] `AC-10` — `AC-MVP-026` é atendido: cliente e profissional recebem 24h/1h conforme canal/fallback; `immediate`, deduplicação, cancelamento sem `sent`, substituição em reagendamento/reatribuição, quiet hours e descarte após início/estado terminal são comprovados com Redis/BullMQ real.
- [x] `AC-11` — Preço `fixed`/`from`/`range`/`on_request` é snapshotado corretamente; `on_request` não bloqueia criação/confirmação/conclusão e permanece nulo, sem ser exibido como zero/pagamento processado.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `pnpm --filter api test` — domínio, tempo, estados, autorização e concorrência PostgreSQL.
- Suíte de integração BullMQ em CI — expiração, lembretes, retry e replay com Redis real.
- `pnpm --filter contracts test` — DTOs, máquinas de estado e serialização.
- `pnpm --filter web test` e `pnpm --filter mobile test` — jornada e formulários.
- `make typecheck`, `make lint` e `make validate` — quality gates.
- Runner de migrations com e sem a extensão disponível em ambientes controlados — comprovar invariantes em ambos os protocolos.
- Cenários E2E de agenda e lembretes — escopos/filtros, bloqueios, reatribuição, 24h/1h/`immediate`, quiet hours, stale jobs e cancelamento sem envio.
- Revisão visual e WCAG 2.2 AA — visões desktop/mobile da agenda, teclado, leitor de tela, reflow, contraste e status sem dependência de cor.

## Riscos e decisões

- **Método direto canônico:** todas as migrations e contracts de engajamento devem compartilhar `direct_payment_method` com exatamente `pix`, `cash`, `provider_card_machine` e `other_direct`, sem dados de gateway, preservando `AC-MVP-008`; qualquer divergência de implementação deve falhar os testes de contrato/migration.
- **Exclusion constraint indisponível:** locks e checagens continuam obrigatórios e exigem teste de concorrência; índice comum não é garantia.
- **Fuso e horário civil:** offset fixo produz slots incorretos; usar timezone IANA e UTC, com testes de virada/DST aplicável.
- **Expiração versus confirmação:** operações concorrentes precisam lock/versionamento para que uma reserva expirada não seja confirmada indevidamente.
- **`on_the_way` sem tracking:** a transição operacional pode existir nesta fase, mas nenhum ponto/consentimento implícito é criado antes de `TASK-012`.
- **Lembrete obsoleto:** reagendamento, reatribuição ou quiet hours não podem gerar envio atrasado; a revalidação no worker e o descarte após início são obrigatórios mesmo com deduplication keys estáveis.
- **Agenda apenas visual:** filtros, autorização, conflito e alternativa acessível fazem parte do comportamento; uma grade bonita sem essas regras não atende o aceite.
- **Preço como pagamento:** `on_request`/faixa são referência e não bloqueiam a reserva; a interface não pode prometer cobrança processada nem inventar valor.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhum agendamento, migration ou job foi implementado.
- `2026-12-11` — `TASK-015` ampliou o escopo com agenda profissional `FR-BOOKING-009`–`013` e lembretes `FR-NOTIFICATION-009`–`015`, mantendo os primitives genéricos em `TASK-007` e o comportamento específico de appointments nesta task.
- `2026-12-14` — `TASK-020` tornou preço uma referência opcional (`fixed`/`from`/`range`/`on_request`) sem bloquear a reserva ou representar pagamento.
- `2026-12-16` — Iniciada por decisão do usuário com `TASK-005` e `TASK-007` ainda `in_progress`. Entregue o fluxo em que o profissional confirma (`pending_provider`): migrations `0015`/`0016` (constraints de exclusão com `btree_gist`, histórico append-only), horários livres, criação idempotente, transições, expiração, proposta de novo horário, troca de profissional, declaração de pagamento, contestação, agenda dia/semana/mês e lembretes sobre os primitives de `TASK-007`, com telas em `apps/web`.
- `2026-12-16` — Pendente, por item: `BOOKING-02` sem filtro por `location`; `BOOKING-04` sem outbox em `on_the_way`/`in_progress` (não geram aviso); `BOOKING-05` testado com Redis real só localmente (o job do CI ainda não foi conferido); `BOOKING-08` sem mobile, sem revisão de leitor de tela e sem gestão de bloqueios dentro da agenda (ficam em “Horários e bloqueios”); `BOOKING-09` sem a opção de alertas operacionais de `owner`/`manager`; `BOOKING-10` sem retries HTTP, DST só em teste unitário. Colunas ainda não criadas: `business_notes`, `completion_reversed_at`, `dispute_status`, `metadata` do histórico e `version` da proposta; a reversão de conclusão por moderação não existe. Endereço é capturado só em serviços `at_business` e devolvido apenas com horário confirmado; em atendimento no cliente ele vai nas observações. O booking instantâneo e os limites antiabuso continuam em `TASK-023`: hoje não há limite de pedidos por cliente. Sem worker local, a própria API expira e envia a cada 30 s. A lista “Meus horários” e a agenda não paginam (100 e 500 itens).

- `2026-12-16` — `BOOKING-04`: o cliente passa a ser avisado em `on_the_way` e `in_progress`, na mesma transação da mudança; `test/booking.test.ts` cobre o aviso de início sem duplicar.

- `2026-12-16` — Fechados com evidência:
  - `BOOKING-02`/`BOOKING-09`: agenda filtra por serviço e unidade, regra de outra unidade não abre horário, `owner`/`manager` liga alertas operacionais (migration `0018`, API e web) e o worker confere de novo o destinatário.
  - `AC-07`/`AC-11`: `test/booking.test.ts` (falha de envio não bloqueia consulta/cancelamento; `fixed`, `from`, `range` e `on_request` preservados até a conclusão; aceites simultâneos com um só efeito).
  - `AC-10`: `make test-queue` com Redis real (11 casos): cancelamento sem `sent`, descarte após início, troca de profissional, `immediate` único, silêncio que passa do início e fallback por e-mail.
  - Corrigido: o evento de expiração podia esperar a rodada seguinte quando o relógio do banco estava à frente.
  - Abertos: `BOOKING-05`/`AC-08` (fila no CI), `BOOKING-08`/`AC-09` (mobile e leitor de tela), `BOOKING-10` (retries HTTP e WCAG).
- `2026-12-16` — Cliente no app: marcação, lista, detalhe, cancelar, propor e decidir novo horário, declarar pagamento e contestar. No emulador Android: marcação confirmada e cancelamento com motivo; as demais ações só por código e testes do web/API. Agenda do profissional segue só no web. A tela passou a recuar com o teclado também no Android. Sem leitor de tela (`AC-09` segue aberto).

- `2026-12-16` — Auditoria dos critérios contra código e testes. Nada novo pôde ser marcado com evidência. Seguem abertos: `BOOKING-05` (fila real em CI), `BOOKING-08` (mobile, visão semana/mês), `BOOKING-10`, `AC-08`, `AC-09`.
- `2026-12-17` — `make test-queue` (Redis 7 real, PostgreSQL local) falhava em 2 de 11 casos desde a confirmação imediata (`TASK-023`): o teste de expiração ainda partia de reserva pendente (agora nasce `confirmed` e só `pending_provider` expira) e o de aviso imediato esperava zero lembretes, que a reserva já cria, e contava também o push da confirmação. Era teste desatualizado, sem defeito de produto: o caso de expiração agora marca a linha como `pending_provider` e o do aviso imediato remove os lembretes da reserva antes de medir e conta só o push dos lembretes. Resultado: 11/11 passam; `tsc`, ESLint e Prettier limpos. `BOOKING-05` e `AC-08` seguem abertos: falta uma execução do job `Testes da fila` do CI (sem `gh` aqui, não confirmei o estado do CI) e os retries HTTP de `BOOKING-10`.
- `2026-12-17` — Agenda do profissional no app (`BOOKING-08`, parte mobile). Aba Negócios: com sessão, lista os negócios da conta (`GET /me/businesses`) e abre `Agenda de <negócio>`; sem negócio ou sem sessão, mantém o aviso de cadastro. Rota `agenda/[businessId]` com guard de sessão e tela em `screens/agenda/`: lista por dia (alternativa acessível, sem grade), visões Dia/Semana/Mês com Anterior/Hoje/Próximo (semana começa na segunda, mês pelo calendário civil, `todayIn` no fuso do negócio), filtros por profissional (só com `canSeeAll`), serviço, unidade (só com mais de uma), situação e "só os meus" em formulário Bit Form/Zod, enviando só o que foi escolhido. Cada horário mostra início–fim, serviço, cliente, profissional e a situação em texto (conflito com bloqueio, aguardando atualização, proposta e contestação sem depender de cor) e abre o detalhe existente, onde as ações seguem as permissões da API. 9 testes novos: intervalos, fuso perto da meia-noite, consulta de filtros, lista com conflito, troca de visão, erro com nova tentativa e a entrada pela aba. Mobile: `tsc`, ESLint e Prettier limpos, 63 testes Jest. Não foi rodado em emulador nem com leitor de tela; bloqueios, reagendamento e reatribuição pelo app seguem só no web. `BOOKING-08` e `AC-09` seguem abertos por isso.
- `2026-12-18` — `BOOKING-05` marcado: a expiração é coberta por `booking.test.ts` (uma única vez, libera a agenda e avisa) e por `test-queue` com Redis real no job `Fila` do CI, que passou na execução #38 (`ed07e21`). A execução #39 (`9ef1e6a`) falhou nesse job porque três testes da fila ainda esperavam lembrete por e-mail, removido pelo ADR 0020; os testes foram ajustados e passam localmente (11/11), mas ainda sem execução verde no CI. Em aberto: `BOOKING-08`, `BOOKING-10`, `AC-08`, `AC-09`.
- `2026-12-18` — `BOOKING-08`, app: a agenda abre **Bloqueios e folgas** (rota `blocks/[businessId]`: lista, criar para o negócio inteiro ou um profissional e remover) e o detalhe do horário oferece **Trocar profissional** quando a API permite e há mais de um para o serviço. Com o reagendamento que já existia, as ações de agenda do web agora existem no app. Evidência: `apps/mobile/test/blocks.test.tsx` e Jest. Não rodado em emulador nem com leitor de tela, por isso `BOOKING-08` e `AC-09` seguem abertos (`GOLIVE-08`).
- `2026-12-18` — `BOOKING-10`, cenários que faltavam em `booking.test.ts`: limite `[início, fim)`, corte do dia da agenda no fuso do negócio, duas trocas simultâneas para o mesmo profissional, dois aceites simultâneos para o mesmo horário e acesso cruzado (agenda, cancelar, remarcar, trocar e contestar). Todos passaram sem mudar o produto. `BOOKING-10` segue aberto pela WCAG em aparelho/leitor de tela.
- `2026-12-18` — App no emulador Android: reserva com pagamento e observação confirmada na hora e visível na agenda do negócio.
- `2026-12-21` — App: a agenda ganhou a escolha de receber os lembretes dos atendimentos da equipe, exibida só quando a API permite. `test/agenda.test.tsx`; salva no emulador Android. Sem leitor de tela.

## Evidências de conclusão

Parciais, em `2026-12-16`: `make validate` com código 0; `apps/api/test/booking.test.ts` (concorrência no mesmo horário, exclusão no banco, idempotência, rodízio entre profissionais, snapshot sob consulta, acesso cruzado, confirmação/lembretes/cancelamento, expiração, remarcação, bloqueio e reatribuição, conclusão e contestação), `slots.test.ts`, `lifecycle.test.ts` e `apps/web/test/appointments.test.ts`. No navegador a 320px: reserva, agenda mensal e confirmação. `make test-queue` (Redis real): expiração pela varredura periódica e lembrete válido entregue ou obsoleto descartado.
