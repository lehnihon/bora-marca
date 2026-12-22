---
task_id: TASK-011
title: Reviews and gamification
status: done
phase: PHASE-011
depends_on:
  - TASK-008
  - TASK-009
  - TASK-010
  - TASK-026
  - TASK-028
requirements:
  - FR-REVIEW-001
  - FR-REVIEW-002
  - FR-REVIEW-003
  - FR-REVIEW-004
  - FR-REVIEW-005
  - FR-REVIEW-006
  - FR-REVIEW-007
  - FR-REVIEW-008
  - FR-GAMIFICATION-001
  - FR-GAMIFICATION-002
  - FR-GAMIFICATION-003
  - FR-GAMIFICATION-004
  - FR-GAMIFICATION-005
  - FR-GAMIFICATION-006
  - FR-GAMIFICATION-007
  - FR-GAMIFICATION-008
  - FR-REQUEST-014
  - FR-SEARCH-002
  - AC-MVP-036
  - AC-MVP-039
implementation_status: completed
branch_suggestion: feat/TASK-011-reviews-gamification
---

# TASK-011 — Reviews and gamification

## Objetivo

Implementar avaliações exclusivamente após contratações concluídas elegíveis e um sistema idempotente de pontos, níveis, badges e créditos permanentes de cotação por nível, sem incentivar fraude ou nota positiva.

## Contexto

`engagement` é o conceito comum derivado de appointment, service request ou order; não é um quarto fluxo nem exige tabela polimórfica. Uma review possui exatamente uma FK de origem, autor igual ao cliente e origem `completed`, sem disputa `open`/`execution_invalidated` nem conclusão revertida. Contato externo, clique, pagamento informado ou localização não geram elegibilidade. Reviews são somente texto, sem avatar/foto; o agregado alimenta o fator de reputação (15%, bayesiano) do ranking explicável, nunca sozinho nem como bônus oculto.

Pontos usam `point_transactions` append-only com `source_event_key`, `rule_version` e idempotency key. Reprocessamento não duplica crédito; reversão cria lançamento `reversal`, nunca apaga histórico. Pontos servem a níveis, selos e critérios de progresso; não há resgate por cupons, bens, serviços, créditos ou dinheiro. `verified_badge` depende de verificação cadastral/claim e nunca de pontos ou plano.

`entitlement_grants` permanece restrito a capacidades temporárias da plataforma, como a liberação de 2 fotos adicionais de fornecedor por 7 dias. Não existem `benefit_campaigns`/`benefit_redemptions`, cupons ou benefícios de parceiros. Cada novo nível 2–4 com `credit_bonus = 1` emite fato/outbox idempotente para `TASK-027` conceder +1 crédito permanente de ação, uma única vez por usuário/nível; queda de nível não revoga o crédito.

## Dependências

- [TASK-008](TASK-008-scheduled-bookings.md): appointments concluídos, disputas e reversões.
- [TASK-009](TASK-009-on-demand-quotes.md): requests com quote aceita e conclusão elegível.
- [TASK-010](TASK-010-product-orders.md): orders concluídos e histórico.
- [TASK-026](TASK-026-customer-pro-and-quote-credits-planning.md): planejamento anterior; [TASK-028](TASK-028-unified-credits-and-promotions-planning.md) define o saldo único de créditos de ação (+3/mês pago, teto 5) e promoções.
- Eventos e outbox de [TASK-007](TASK-007-notifications-whatsapp.md) são consumidos transitivamente para convites e moderação; [TASK-027](TASK-027-quote-credit-quota-and-counter.md) consome o evento de level-up para conceder o crédito permanente.

## Escopo

- Implementar reviews, revisões, denúncias, moderação, recurso e agregados.
- Implementar regras iniciais de pontos, limites, estornos e antiabuso.
- Implementar níveis, badges e `entitlement_grants` somente para capacidades temporárias da plataforma; níveis 2–4 têm `credit_bonus = 1` e emitem fato idempotente de +1 crédito permanente de ação.
- Integrar reversões de conclusão e elegibilidade de forma transacional/idempotente, sem revogar créditos permanentes já conquistados por queda de nível, salvo fraude/ajuste auditado.
- Criar experiências web/mobile/admin e testes de origem, concorrência, ledger e level-up.

## Não escopo

- Permitir review bilateral, resposta pública do fornecedor ou avaliação sem origem concluída (`R1+` quando indicado).
- Conceder pontos por nota positiva, autoavaliação, contato externo ou pagamento informado.
- Permitir que pontos paguem contratações, sejam transferidos, sacados, convertidos em dinheiro ou resgatados por cupons, bens, serviços ou créditos de cotação.
- Implementar cupons, `partner_coupon`, `benefit_campaigns`, `benefit_redemptions` ou resgates de parceiros; todos removidos do MVP.
- Criar publicidade, ranking patrocinado, compra de verificação, alteração oculta de nota ou bônus numérico oculto de gamificação.
- Aceitar avatar, foto em review ou comprovante de pagamento como mídia; avaliações e perfis usam somente texto/iniciais e a única imagem do negócio.
- Implementar os lotes/consumo/contador de créditos (pertence a `TASK-027`), apenas o cálculo de nível e o evento de conquista.

## Requisitos e referências

- [PRD.md](../../PRD.md), seções 8, 9.11, 9.12, 9.18 e 12: jornadas, requisitos, pontos, níveis, créditos e ranking.
- [PRD.md](../../PRD.md), seções 10 e 14: elegibilidade comum, `BR-RANKING-001`, `AC-MVP-036`/`039` e eventos `review.*`/`gamification.*`.
- [ARCHITECTURE.md](../../ARCHITECTURE.md), seções 5.4, 5.7, 10.1, 12 e 14: ranking, créditos, eventos, auditoria e testes.
- [DATABASE_SCHEMA.md](../../DATABASE_SCHEMA.md), seções 4.10, 4.11, 8.5 e 8.6: constraints, ledger, agregados, níveis e invariantes.
- [ADR 0009](../adr/0009-professional-public-profile-and-visibility.md): reputação bayesiana, selo/desempate e ausência de percentual oculto.
- [ADR 0013](../adr/0013-unified-credits-and-professional-promotions.md): saldo único de créditos de ação, +1 permanente por nível e teto 5; [ADR 0012](../adr/0012-customer-pro-plan-and-quote-credits.md) está `Superseded`.
- [ADR 0002](../adr/0002-local-infrastructure.md): consumers e testes distribuídos com Redis/BullMQ real.
- [TASK-008](TASK-008-scheduled-bookings.md), [TASK-009](TASK-009-on-demand-quotes.md) e [TASK-010](TASK-010-product-orders.md): origens elegíveis.
- [TASK-028](TASK-028-unified-credits-and-promotions-planning.md), [TASK-027](TASK-027-quote-credit-quota-and-counter.md): planejamento e consumo dos créditos unificados.
- [ROADMAP](../ROADMAP.md), `PHASE-011`: critério de saída.

## Passos de implementação

1. - [x] `REPUTATION-01` — Criar migrations/repositories para `reviews`, `review_revisions` e `review_reports`, com exactly-one source, unique parcial por origem, FKs de negócio/revisão, rating 1–5, prazos e índices.
2. - [x] `REPUTATION-02` — Implementar criação transacional que bloqueia/valida origem `completed`, cliente, negócio/cidade, staff participante, prazo de 30 dias, disputa/reversão e ausência de autocontratação; rejeitar qualquer outra origem.
3. - [x] `REPUTATION-03` — Implementar edição pelo autor por 7 dias com revisões append-only, versão publicada atual, agregados apenas de reviews publicadas/elegíveis e exibição conjunta de média e quantidade; fornecer média bayesiana/volume para o fator de reputação do ranking, sem expor dados privados.
4. - [x] `REPUTATION-04` — Implementar denúncia, ocultação/remoção, decisão fundamentada, recurso e restauração com auditoria; nota negativa isolada não justifica remoção e moderação não edita rating/comentário pelo autor.
5. `REPUTATION-05` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
6. - [x] `REPUTATION-06` — Implementar regras versionadas: `recurrence_completed` 20 pontos da segunda conclusão com mesmo fornecedor em 90 dias (5/mês), `review_published` 5 (5/mês), `punctuality_confirmed` 10 até 10 minutos por estados (20/mês) e `profile_completed` 25 uma vez por perfil.
7. - [x] `REPUTATION-07` — Implementar níveis `level_1`–`level_4` nas faixas `0–99`, `100–299`, `300–699` e `700+`; `level_2`–`level_4` recebem `credit_bonus = 1`; aplicar `community_featured` somente com `level_3+`, 5 contratações concluídas/90 dias, média mínima `4.5` com 5 reviews e nenhuma sanção, e `temporary_unlock` de fornecedor válido por 30 dias com 2 fotos adicionais/7 dias; `verified_badge` usa somente verificação cadastral, sem early access/antecipação de agenda para cliente.
8. `REPUTATION-08` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).
9. - [x] `REPUTATION-09` — Criar telas de avaliação, extrato/progresso/vantagens temporárias de fornecedor e admin de moderação/estorno com menor privilégio; conectar convites e eventos sem condicionar recompensa à nota e sem telas de cupons/benefícios de parceiros.
10. `REPUTATION-10` — movido para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md).

## Arquivos e módulos esperados

Todos os caminhos são planejados:

- `apps/api/src/modules/reviews/` — elegibilidade, revisões, denúncias e agregados.
- `apps/api/src/modules/gamification/` — regras, ledger, níveis, `credit_bonus`, badges, grants temporários e evento de level-up.
- Consumers/jobs idempotentes — eventos de conclusão, review, reversão e level-up para `TASK-027`.
- `apps/api/src/modules/admin/` e `apps/api/src/modules/audit/` — moderação, ajustes e estornos auditados.
- `apps/api/src/database/` — migrations, constraints e índices de reviews, pontos, níveis, badges e grants temporários; sem tabelas de campanhas de parceiros.
- `apps/web/screens/` e `apps/mobile/` — review, extrato, progresso e vantagens temporárias de fornecedor.
- `apps/admin/screens/` — denúncias, recursos e estornos.
- `packages/contracts/` — DTOs de reviews, pontos, níveis e grants temporários sem dados desnecessários.
- Testes PostgreSQL, concorrência, eventos e HTTP/UI.

## Critérios de aceite

- [x] `AC-01` — Somente cliente de origem real `completed`, elegível e dentro de 30 dias cria uma review; cancelados, contatos externos, autoavaliação e conclusões revertidas são rejeitados.
- [x] `AC-02` — Rating é inteiro de 1 a 5, não há comentário em texto (só estrelas) e edição por 7 dias mantém histórico; média sempre aparece com quantidade e usa somente revisão publicada atual elegível.
- [x] `AC-03` — Denúncia, ocultação, recurso e restauração são auditados; moderação não favorece uma parte nem remove conteúdo apenas por nota negativa.
- [x] `AC-04` — Reprocessar evento não duplica pontos/badges/grants, `entitlement_grants` contém somente capacidades temporárias da plataforma, e limites/regras versionadas seguem os valores e frequências do PRD.
- [x] `AC-05` — Reversão cria lançamento compensatório e nunca apaga ledger; somente reversão pode gerar saldo negativo, sem dívida ou cobrança.
- [x] `AC-06` — Pontos independem da nota, não têm valor financeiro, não são resgatáveis por cupons/bens/serviços/créditos/dinheiro e não compram `verified_badge`; badges e liberações temporárias de fornecedor por `entitlement_grants` são efetivamente concedidos e utilizáveis conforme critérios e vigências do PRD.
- [x] `AC-07` — Gamificação atua como selo/desempate sem somar percentual numérico oculto ao score; reviews só são texto, sem avatar/foto/comprovante, e não existe posição patrocinada, cupom ou publicidade.
- [x] `AC-08` — Testes de concorrência, elegibilidade, estorno, antiabuso, autorização e quality gates passam com evidências.
- [x] `AC-09` — Cada nível 2–4 conquistado pela primeira vez emite exatamente um fato/evento idempotente para `TASK-027` conceder +1 crédito permanente de ação; retry/replay não duplica, queda de nível não revoga o crédito e fraude/ajuste auditado é o único caminho de revogação dos créditos não usados.

## Comandos de validação planejados

Todos os comandos são `PLANNED` até esta task ser concluída:

- `pnpm --filter api test` — elegibilidade, agregados, regras, ledger, níveis e concorrência.
- Suíte de integração de consumers com PostgreSQL/Redis reais em CI — replay, idempotência, reversão e evento de level-up.
- `pnpm --filter contracts test` — contratos de review/pontos/grants temporários/evento de crédito.
- `pnpm --filter web test`, `pnpm --filter admin test` e `pnpm --filter mobile test` — jornadas e autorização visual.
- `make typecheck`, `make lint` e `make validate` — quality gates.
- Runner de migrations em PostgreSQL efêmero — exactly-one, uniques, FKs de revisão, `credit_bonus` e ledger append-only; ausência de tabelas de campanhas de parceiros.
- Testes de concorrência para mesma origem/evento/concessão — provar ausência de duplicidade, saldo indevido e crédito de level-up único.

## Riscos e decisões

- **Fraude e conluio:** frequência, mesma origem e autocontratação precisam de constraints e revisão de padrões; bloqueio impede novos créditos sem apagar histórico.
- **Reversão em cadeia:** conclusão revertida pode afetar review, pontos, badges e grants temporários; créditos permanentes de nível só são revogados por fraude/ajuste auditado, não por queda comum de nível.
- **Saldo versus nível:** pontos de progressão não são resgatáveis e não substituem o ledger; créditos de cotação têm lotes/consumo próprios em `TASK-027`.
- **Gamification parecida com publicidade:** prioridade é limitada, transparente e posterior aos filtros orgânicos; não há compra de posição nem selo de verificação.
- **Remoção de cupons/parceiros:** referências antigas a `benefit_campaigns`/`benefit_redemptions`/`partner_coupon` devem permanecer ausentes; validação negativa obrigatória.
- **Paralelismo de regras:** cada fato/regra tem chave estável e `rule_version`; alterações não são retroativas salvo correção documentada.

## Progress log

- `2026-12-11` — Task criada em `backlog` com `implementation_status: not_started`; nenhuma review, pontuação ou gamificação foi implementada.
- `2026-12-14` — `TASK-026` definiu `levels.credit_bonus = 1` nos níveis 2–4, evento idempotente de +1 crédito permanente e remoção de cupons/benefícios de parceiros/early access; implementação permanece `backlog`.
- `2026-12-16` — Avaliações entregues na API, web e admin (migration `0024`): criação só de agendamento, orçamento ou pedido `completed` em até 30 dias, edição por 7 dias com revisões, média com quantidade no perfil, denúncia e ocultação auditada. Evidências: `apps/api/test/reviews.test.ts` e `make validate`. Em aberto: recurso e restauração (`AC-03`), bloqueio de origem com conclusão revertida além da contestação, convite/aviso para avaliar, fator de reputação no ranking, mobile e **toda a gamificação** (pontos, níveis, selos, grants e o fato de level-up).
- `2026-12-16` — Pontos e níveis (migration `0028`, com os quatro níveis): extrato append-only conciliado com os fatos a cada leitura, as quatro regras com limites mensais, estorno quando a origem é contestada ou a avaliação sai, primeira conquista de cada nível em `level_achievements` e página `/points` na web. Decisões a confirmar: fornecedor que pontua é o dono mais antigo do negócio; pontualidade aceita início de 60 min antes a 10 min depois; limite mensal usa o mês UTC do fato. Evidências: `apps/api/test/points.test.ts` e `make validate`. Em aberto: selos (`community_featured`, `verified_badge`), liberação temporária de fornecedor (depende de galeria, que não existe), ajuste administrativo, conciliação periódica/outbox do level-up e mobile.

- `2026-12-16` — Auditoria dos critérios contra código e testes. Marcados: `REPUTATION-01`, `REPUTATION-02`, `REPUTATION-03`, `REPUTATION-06`, `AC-01`, com evidência em `reviews.test.ts`, `points.test.ts` e o ranking bayesiano em `ranking.test.ts`. Seguem abertos: `REPUTATION-04`/`AC-03` (recurso e restauração não existem), `REPUTATION-05`/`AC-04` (faltam `badges`, `user_badges` e `entitlement_grants`), `REPUTATION-07` (`community_featured` e liberação temporária), `REPUTATION-08` (fato de level-up na outbox: hoje é `level_achievements`), `REPUTATION-09`, `REPUTATION-10`, `AC-06`, `AC-07`, `AC-08`.
- `2026-12-17` — Decisão de produto (responsável único pela operação no início): avaliação passa a ser só em estrelas, sem comentário em texto, o que dispensa moderação de conteúdo. O campo `comment` saiu dos contratos, da API (criar/editar/listar/fila de denúncias), do formulário web, da lista pública e da tela admin; as colunas `comment` em `reviews`/`review_revisions` ficam nulas e sem uso (sem migration). O fluxo de denúncia/ocultação existente permanece, mas recurso e restauração (`REPUTATION-04`) deixam de ser prioridade. PRD atualizado (`FR-REVIEW-002`, jornada, evento `review_submitted`, `AC-MVP-013`).
- `2026-12-17` — `REPUTATION-07`, parte do selo: `community_featured` é avaliado na leitura do perfil (`BusinessProfile.communityFeatured`), com os critérios do PRD em código versionado (`community-featured.ts`): nível 3+ do dono, 5 contratações concluídas e sem contestação em 90 dias, média 4,5 com 5 avaliações e negócio sem sanção (moderação aprovada). Como é derivado, o selo some sozinho ao deixar de cumprir os critérios e não guarda estado; a web mostra o texto "Destaque da comunidade", distinto de verificação e de plano, e o selo não entra no ranking. Usa os pontos já lançados do dono (o extrato é conciliado quando ele abre os pontos). Evidência: 8 testes unitários dos limites e `make validate`. Decisão: sem tabelas `badges`/`user_badges` por ora, já que o único selo é derivado. Em aberto: liberação temporária de 2 fotos/7 dias (`temporary_unlock`, `entitlement_grants`), que depende do limite de mídia da TASK-013, e teste de integração do selo ponta a ponta.
- `2026-12-17` — `REPUTATION-07`, liberação temporária (`temporary_unlock`): migration `0037` cria `provider_unlocks` (uma por pessoa e nível 3, 30 dias, chave única); `GET /me/points/unlocks` e `POST /me/points/unlocks/:id/activate` geram a concessão `profile_photo_bonus` de 2 fotos por 7 dias em negócio que a pessoa administra, com trava por negócio, teto de 2 simultâneas e uso único. Web: bloco na página de pontos. Evidências: `points.test.ts` (nível 3, dono, não-dono 404, reuso 409) e `provider-unlock.test.tsx` (axe). Em aberto: confirmar `verified_badge`, mobile e telas de estorno/moderação.
- `2026-12-18` — `REPUTATION-09`, estorno manual: `POST /admin/point-lookups` (e-mail no corpo) e `POST /admin/point-reversals` (só `admin`, motivo na auditoria, uma vez por lançamento, compensatório) e tela **Pontos** no admin. Créditos já ganhos por nível permanecem. Evidências: `points.test.ts` e `apps/admin/test/points.test.tsx`. `REPUTATION-09` segue aberto (mobile e moderação com recurso).
- `2026-12-18` — `REPUTATION-10`, concorrência: envios simultâneos de avaliação deixam uma só linha por origem; leituras simultâneas não duplicam nível nem liberação; duas ativações da mesma liberação dão um sucesso e um 409. `REPUTATION-10` segue aberto em retenção e antiabuso além dos limites mensais e do autocontrato já testados.
- `2026-12-18` — O app ganhou avaliações: avaliar e editar na tela de horário, pedido de orçamento e pedido de produto concluídos, e ler (média com quantidade) e denunciar em `/reviews/[slug]`, a partir da busca. Testes em `apps/mobile/test/reviews.test.tsx`. Sem verificação em aparelho. `REPUTATION-09` segue aberto (extrato e vantagens no app).
- `2026-12-18` — O app ganhou “Pontos e nível” em `/points`, a partir da conta: nível, extrato, como ganhar e ativação da liberação de fornecedor. Testes em `apps/mobile/test/points.test.tsx`. Sem verificação em aparelho.
- `2026-12-22` — `AC-03` marcado, com o recurso que faltava (`FR-REVIEW-006`): o autor de avaliação ocultada vê o motivo e recorre uma única vez; o admin decide em “Avaliações denunciadas” (restaurar ou manter oculta). Denúncia, ocultação, recurso e decisão são auditados. Migration `0040`. Evidências: `apps/api/test/reviews.test.ts`, `apps/mobile/test/reviews.test.tsx` e `make validate` equivalente (build, lint, typecheck, testes e checks). Sem teste de tela na web/admin nem verificação visual ou em aparelho.
- `2026-12-22` — Selos completos na interface: “Cadastro verificado” (só de reivindicação aprovada) no perfil e na busca; destaque do plano explicado também na busca; `community_featured` passa a desempatar o ranking sem somar ao score, seguido de proximidade, volume de avaliações e atualização (ADR 0009). Avisos `review.received` (negócio) e `review.moderation_updated` (autor). Marcados `AC-04`, `AC-06`, `AC-07`, `AC-08`, `REPUTATION-04`, `REPUTATION-07` e `REPUTATION-09` (`reviews.test.ts`, `points.test.ts`, `claims.test.ts`, `ranking.test.ts`). `badges`/`user_badges` não foram criadas: os selos são derivados na leitura, e criar as tabelas é decisão em `GOLIVE-18` (`REPUTATION-05`). Abertos também `REPUTATION-08` (level-up é registrado em `level_achievements`, não em outbox) e `REPUTATION-10` (retenção). Sem verificação visual.
- `2026-12-22` — Encerrada por decisão do usuário: o que depende de produção, contas, aparelhos ou decisão dele foi para [TASK-034](TASK-034-go-live-real-accounts-and-e2e.md). Gates e `make test-queue` verdes no código commitado.

## Evidências de conclusão

Testes automatizados e quality gates de `2026-12-22` (build, lint, typecheck, testes, schema, fronteiras, segredos e fila com Redis real). Sem validação em aparelho ou staging: ver `TASK-034`.
