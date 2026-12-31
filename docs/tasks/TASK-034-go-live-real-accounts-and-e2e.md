---
task_id: TASK-034
title: Go-live with real accounts and end-to-end verification
status: backlog
phase: PHASE-014
depends_on:
  - TASK-004
  - TASK-005
  - TASK-008
  - TASK-009
  - TASK-010
  - TASK-011
  - TASK-012
  - TASK-017
  - TASK-022
  - TASK-029
  - TASK-006
  - TASK-007
  - TASK-013
  - TASK-021
  - TASK-023
  - TASK-024
  - TASK-033
requirements:
  - FR-NOTIFICATION-008
  - NFR-SECURITY-001
implementation_status: not_started
branch_suggestion: chore/TASK-034-go-live
---

# TASK-034 — Go-live with real accounts and end-to-end verification

## Objetivo

Reunir tudo o que depende de contas, infraestrutura ou aparelhos reais e provar o produto ponta a ponta fora do ambiente local. As tasks `TASK-006`, `TASK-007`, `TASK-013`, `TASK-021`, `TASK-023` e `TASK-024` foram encerradas com o código e os testes locais, e os critérios que só podem ser provados fora daqui estão listados abaixo, copiados das tasks de origem.

## Contexto

Decisão do usuário em `2026-12-17`: concluir as tasks antigas e mover os itens externos para esta task final. Nenhum critério foi enfraquecido; só mudou onde a evidência será produzida. Esta task não se confunde com [TASK-014](TASK-014-production-readiness.md), que trata de prontidão geral de produção; as duas devem ser reconciliadas ao iniciar.

## Dependências

Tasks de origem acima e [TASK-033](TASK-033-plan-billing-abacatepay.md) para a cobrança.

## Escopo

Os itens abaixo, cada um com responsável (V = você, C = Claude), pré-requisito e evidência esperada.

## Não escopo

- Novas funcionalidades de produto.
- Importador de dados públicos (fonte indefinida; pós-MVP).

## Passos de implementação

1. - [ ] `GOLIVE-01` (V+C) — **E-mail transacional (Brevo):** conta, domínio verificado, `BREVO_API_KEY`, `MAIL_FROM_EMAIL`; testar verificação de conta, recuperação de senha e, opcional, código de reivindicação. Avisos não saem por e-mail ([ADR 0020](../adr/0020-notifications-push-and-in-app-only.md)). Origem: `TASK-006` `CLAIM-09`, `TASK-007` `NOTIFY-05`.
2. - [ ] `GOLIVE-02` (V+C) — **WhatsApp (Meta Cloud API), só o código da reivindicação:** número de teste (token e `phone_number_id` só em `apps/api/.env.local`, destinatários cadastrados no painel da Meta), modelo `authentication` aprovado; testar o código. Webhook de status de entrega é opcional e não é necessário para enviar; produção exige app publicado e verificação do negócio. Origem: `TASK-006`, `TASK-007`.
3. - [ ] `GOLIVE-03` (V+C) — **Push (opcional no lançamento):** Android exige projeto Firebase (FCM, gratuito); iPhone exige conta Apple Developer paga (chave APNs). Avisos ficam sempre na caixa interna (web, app e painel); se push entrar, usar o Expo Push Service sobre FCM/APNs. Origem: `TASK-007` `NOTIFY-05`.
4. - [ ] `GOLIVE-04` (V+C) — **Redis e worker:** produção e staging exigem Redis real (BullMQ) e processo `worker` separado (AGENTS §10); `inline` só local. Provisionar Redis gerenciado, rodar `make test-queue` em CI/staging e anexar evidência de retries, lease, concorrência, isolamento de falhas, idempotência e dead letter. Origem: `TASK-007` `NOTIFY-09`, `AC-04`.
5. - [ ] `GOLIVE-05` (V+C) — **Mídia em disco local:** volume persistente em produção, backup e restauração junto com o banco, espaço em disco monitorado e `/local-storage/*` chegando à API pelo proxy. **Adiado por decisão de `2026-12-22` ([ADR 0022](../adr/0022-local-disk-media-storage-first.md)):** Space, lifecycle, `SpacesObjectStorage` contra um Space real, `CdnPurgePort` real e ferramenta de cópia dos objetos. Origem: `TASK-021` `MEDIA-02`, `MEDIA-07`, `MEDIA-08`; `TASK-024` `PROFILE-06`; `TASK-013` `PLAN-08`, `AC-10`.
6. - [ ] `GOLIVE-06` (V+C) — **Cobrança (AbacatePay):** (a) homologação com a chave `abc_dev_`: webhook em URL pública HTTPS (túnel ou staging) com segredo e `ABACATEPAY_WEBHOOK_PUBLIC_KEY`, pagamento de teste ponta a ponta e ajuste do extrator ao payload real (fecha `TASK-033` `BILLING-08`); (b) produção, só no lançamento: chave `abc_prod_`, assinaturas habilitadas, webhook recadastrado e uma cobrança real mínima com estorno manual.
7. - [ ] `GOLIVE-07` (V+C) — **Hospedagem, domínio e TLS:** escolher o provedor, `make prod`/deploy, variáveis de produção, migrations controladas e backups.
8. - [ ] `GOLIVE-08` (V) — **Testes em aparelho (recomendado, não bloqueia o piloto):** TalkBack (Android) e VoiceOver (iPhone) percorrendo login, busca, pedido de orçamento, reserva e planos; smoke test do app com `expo-location` e envio de fotos; revisão visual no iOS. Origem: `TASK-004`, `TASK-021` `MEDIA-05`, `TASK-022`. Também cobre a revisão manual com leitor de tela e a QA visual de `TASK-004` (`CLIENT-09`, `AC-09`) e o smoke test do app em aparelho. Inclui ainda o carrinho e os pedidos (`TASK-010` `ORDER-08`), o rastreamento com tela aberta, permissão e bateria (`TASK-012` `TRACKING-03`, `TRACKING-09`), a agenda (`TASK-008` `BOOKING-08`, `AC-09`), o GPS (`TASK-022` `LOCATION-04`, `AC-01`, `AC-04`) e a acessibilidade das promoções (`TASK-029` `AC-05`).
9. - [ ] `GOLIVE-09` (V) — **Conteúdo legal:** termos de uso, política de privacidade (LGPD) e cookies.
10. - [ ] `GOLIVE-10` (V) — **Fonte de dados públicos:** decidir se haverá importador; se houver, ele deve chamar o `PublicDataSuppressionGuard` antes de criar ou republicar um perfil (`TASK-006` `AC-06`).
11. - [ ] `GOLIVE-11` (C+V) — **Fotos no app e telas de catálogo:** `expo-image-picker` e `expo-image-manipulator` (WebP, HEIC, orientação, progresso e repetição), telas de fotos de serviço/produto no mobile (a web já tem) sobre `catalog_media`, novo build nativo (dev APK, cerca de 19 min) e teste em aparelho. Origem: `TASK-021` `MEDIA-05`, `AC-02` (fallback no cliente) e `AC-04`. _Parte de código feita em 2026-12-21 (fotos de serviço, produto e pedido, além de logo, capa e galeria, no app, conferidas no emulador Android com armazenamento local); falta aparelho real, iOS e, se desejado, câmera, progresso em percentual e repetição automática._
12. - [ ] `GOLIVE-12` (C+V) — **Perfil público em navegador:** E2E e QA visual da página Pro em phone, tablet e desktop (menor largura, zoom, conteúdo longo), revisão com leitor de tela e decisão sobre métricas de busca sem dados sensíveis (o ADR 0019 não cria analytics). Origem: `TASK-024` `PROFILE-08` e `PROFILE-10`.
13. - [ ] `GOLIVE-13` (V) — **Definição de “alto risco” na reivindicação:** decidir o que exige `admin` em vez de `moderator` (ex.: perfil com muitas avaliações ou plano ativo) e registrar no PRD antes de implementar. Origem: `TASK-006` `CLAIM-05`.
14. - [ ] `GOLIVE-14` (C+V) — **Stack production-like (`make prod`):** reconstruir as imagens com os Dockerfiles atuais (saída `standalone`, sem dependências de desenvolvimento e com healthcheck do worker, ainda **não construídos**), conferir tamanhos e saúde, atualizar sobre uma versão anterior, exercitar os guards fora de desenvolvimento e rodar com `APP_ENV=staging`. Desenvolvimento continua em `make dev`. Origem: `TASK-014` `RELEASE-02`, `RELEASE-03`.
15. - [ ] `GOLIVE-15` (V, depois C) — **Entrega de produtos:** decidir como o negócio define área, taxa e previsão; depois implementar a entrega e o rastreamento dessa origem. Origem: `TASK-010` `ORDER-05`, `AC-04`; `TASK-012` `TRACKING-06`, `AC-01`.
16. - [ ] `GOLIVE-16` (V) — **Mapa no acompanhamento:** decidir se haverá provedor de mapas; hoje a web e o iOS mostram coordenadas em texto. Origem: `TASK-012` `TRACKING-09`.
17. - [ ] `GOLIVE-17` (V) — **Caso do suporte:** dizer o que vale como “caso ativo” para o acesso à localização (número de atendimento externo, como hoje, ou um registro de casos na plataforma). Origem: `TASK-012` `TRACKING-08`, `AC-06`.
18. - [ ] `GOLIVE-18` (V) — **Selos e level-up:** os selos são calculados na leitura e o level-up fica em `level_achievements`; confirmar isso ou pedir as tabelas `badges`/`user_badges` e o evento em outbox previstos na `TASK-011` (`REPUTATION-05`, `REPUTATION-08`).
19. - [ ] `GOLIVE-19` (V) — **Fotos do site:** confirmar a autorização de imagem das pessoas nas fotos do Unsplash (`apps/site/assets/photos/README.md`) ou trocar por fotos próprias antes de publicar. Origem: `TASK-037`.
20. - [ ] `GOLIVE-20` (V, depois C) — **Mapa e endereço:** pôr um contato em `ADDRESS_LOOKUP_USER_AGENT`, rever a fila de consultas se a API passar a rodar em mais de uma cópia e conferir o pin em aparelho Android e iOS. Origem: `TASK-053`, ADR 0028.

## Critérios transferidos

Pedido do usuário em `2026-12-22`: o que é de produção ou depende dele fica nesta task final. O texto abaixo é o das tasks de origem, sem mudança; a referência `GOLIVE` diz o que destrava cada grupo.

### TASK-004 (`GOLIVE-08`)

- [ ] `TASK-004` `CLIENT-09` — Testar builds, bundles, sessões, formulários e paridade fundacional nas quatro superfícies; executar QA visual/manual contra `BRAND.md` e `DESIGN_SYSTEM.md` nas larguras representativas e WCAG 2.2 AA com teclado, leitor de tela, foco, contraste, reflow, redução de movimento e conteúdo longo em PT-BR.
- [ ] `TASK-004` `AC-04` — `AC-MVP-024` possui evidência de site responsivo e WCAG 2.2 AA, com testes de ausência de auth/backoffice, dados privilegiados, segredos, publicidade e conteúdo/parcerias fabricados.
- [ ] `TASK-004` `AC-05` — `FR-CLIENT-001`/`002` orientam os shells web/mobile, seus contratos e exceções explícitas de plataforma; admin permanece separado e restrito, sem funções administrativas nas superfícies de consumo.
- [ ] `TASK-004` `AC-09` — A revisão visual/manual contra `BRAND.md` e `DESIGN_SYSTEM.md` cobre as larguras representativas, conteúdo longo e estados previstos, sem padrões genéricos de IA; teclado, leitor de tela, contraste, foco, reflow e reduced motion atendem WCAG 2.2 AA.

### TASK-007 (`GOLIVE-01`, `GOLIVE-03` e `GOLIVE-04`)

- [ ] `TASK-007` `NOTIFY-05` — Implementar adapters push/email, gestão/revogação de tokens, preferências e seleção de canais para críticos/não críticos, com marketing subordinado a consentimento e destinos protegidos; suportar `appointment_reminder`, `quote_request_opportunity`, agendamento por `scheduled_for`, offsets/quiet hours configuráveis, caixa interna e hooks de revalidação/cancelamento antes do envio para `TASK-008`/`TASK-017`/`TASK-018`. **Movido para a TASK-034 (`GOLIVE-01` a `GOLIVE-03`).**
- [ ] `TASK-007` `NOTIFY-09` — Criar testes locais de comportamento com `inline` e integração CI/staging com PostgreSQL/Redis reais para retry, backoff, leases, concorrência, crash/replay, deduplicação, dead letter, preferências, quiet hours, agendamento/cancelamento genérico e opportunity delayed sem transição indevida a `sent`; deixar cenários específicos de appointment/open quotes para `TASK-008`/`TASK-017`/`TASK-018`. **Movido para a TASK-034 (`GOLIVE-04`).**
- [ ] `TASK-007` `AC-04` — `FR-NOTIFICATION-008` é atendido: a configuração de produção usa Redis/BullMQ real e worker separado; testes em CI/staging comprovam retries, concorrência, lease/recuperação, isolamento de falhas, idempotência, dead letter e inspeção operacional exigidos para release, enquanto `inline` é usado apenas em testes locais adequados e sem Redis local. **Movido para a TASK-034 (`GOLIVE-04`).**

### TASK-008 (`GOLIVE-08`)

- [ ] `TASK-008` `BOOKING-08` — Criar seleção/revisão/gestão com Bit Form/Zod e agenda web/mobile: preço fixo/faixa/sob consulta com aviso de pagamento externo, visões `day`/`week`, navegação `month`, escopos/filtros, pendências/reagendamento/conflito, ações por permissão, bloqueios, reatribuição, dia/lista mobile, teclado/leitor de tela e status não dependentes de cor. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._
- [ ] `TASK-008` `BOOKING-10` — Testar criação/confirmação/reagendamento/reatribuição simultâneos, `[start,end)`, virada de data/DST, bloqueios sobre reservas, escopos/filtros da agenda, lembretes 24h/1h/`immediate`, quiet hours, cancelamento/substituição/stale jobs, retries HTTP/BullMQ reais, disputa/reversão, acesso cruzado, responsividade e WCAG; executar quality gates e atualizar docs com evidências.
- [ ] `TASK-008` `AC-09` — `AC-MVP-025` é atendido: a agenda opera dia/semana e navega por mês com escopos/filtros autorizados, timezone/DST e acessibilidade; bloqueios não ocultam/cancelam appointments existentes e reatribuição valida conflito e avisa as partes afetadas. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._

### TASK-010 (`GOLIVE-15` e `GOLIVE-08`)

- [ ] `TASK-010` `ORDER-05` — Implementar intenção de `pickup`/`delivery` no carrinho e validação completa no pedido interno; delivery exige endereço privado, área, taxa e previsão, enquanto retirada não recebe endereço nem `out_for_delivery`. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-15`)._
- [ ] `TASK-010` `ORDER-08` — Criar UI de carrinho com prévia da mensagem, preços conhecidos/“a confirmar”, CTA WhatsApp e cópia para URL longa; oferecer “Registrar pedido” somente com total calculável, com Bit Form/Zod, acessibilidade e eventos `order.*` apenas no caminho interno. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._
- [ ] `TASK-010` `AC-04` — Delivery valida endereço, área, taxa e previsão; pickup segue ramo próprio sem `out_for_delivery`. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-15`)._

### TASK-011 (`GOLIVE-18`)

- [ ] `TASK-011` `REPUTATION-05` — Criar `point_transactions`, `levels` com `credit_bonus`, `badges`, `user_badges` e `entitlement_grants` restritos a capacidades temporárias da plataforma, com uniques de origem/idempotência, auto-FK única de reversão, projeções reconstruíveis, constraints e índices; não criar tabelas de cupons/campanhas/resgates de parceiros.
- [ ] `TASK-011` `REPUTATION-08` — Integrar consumidores idempotentes, reversões de conclusão/elegibilidade e publicar em outbox o fato de primeiro level-up com `credit_bonus > 0` para `TASK-027` conceder +1 crédito permanente; queda de nível não revoga crédito já concedido, salvo fraude/ajuste auditado; recalcular agregados/badges sem update/delete no ledger.
- [ ] `TASK-011` `REPUTATION-10` — Testar origens inválidas, duas reviews/créditos concorrentes, limites mensais, saldo negativo apenas por reversão, concessões de badges/grants, level-up duplicado, crédito permanente preservado em queda de nível, antiabuso, retenção e quality gates; registrar evidências e atualizar docs.

### TASK-012 (`GOLIVE-15`, `GOLIVE-17` e `GOLIVE-08`)

- [ ] `TASK-012` `TRACKING-02` — Implementar elegibilidade e ativação transacional para appointment, request e order delivery: ação `on_the_way`, participante autorizado, consentimento explícito/versionado e sessão `active` no mesmo commit.
- [ ] `TASK-012` `TRACKING-03` — Implementar coleta mobile periódica somente do fornecedor, com tela contextual de finalidade/destinatários/duração/retenção, permissão revogável, tratamento de rede/bateria e sem coleta contínua em segundo plano ou antes da ativação. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._
- [ ] `TASK-012` `TRACKING-04` — Implementar ingestão autenticada e idempotente com sessão `active`, janela válida, freshness, precisão, frequência-alvo de 30 segundos, faixas de coordenadas/velocidade/direção e deduplicação por `client_event_id`; revogação torna novas ingestões imediatamente inválidas.
- [ ] `TASK-012` `TRACKING-06` — Integrar chegada, conclusão e cancelamento das três origens à sessão na mesma transação, preservando `inactive -> cancelled/expired`; revogação em `inactive` ou `active` transiciona para `cancelled` com `consent_revoked_at`, `revocation_reason` e `ended_at`, interrompe imediatamente a ingestão, impede reabertura e limita o acesso remanescente a no máximo 15 minutos.
- [ ] `TASK-012` `TRACKING-08` — Implementar acesso excepcional de suporte com caso ativo, justificativa, escopo temporal, autorização mínima e auditoria, além dos eventos `tracking.*` sem coordenadas no conteúdo.
- [ ] `TASK-012` `TRACKING-09` — Criar interfaces mobile/web de consentimento, acompanhamento e encerramento com linguagem clara, equivalente textual, estado desatualizado e ações manuais independentes de GPS. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._
- [ ] `TASK-012` `TRACKING-10` — Testar as três origens, ausência de pontos antes/depois da janela, revogação, acesso cruzado/suporte, replay, expiração/retenção e logs sem coordenadas; executar quality gates e atualizar docs/runbooks.
- [ ] `TASK-012` `AC-01` — Antes de `on_the_way` e consentimento válido não existe ponto; toda sessão possui exatamente uma origem e cobre appointment, request e order delivery.
- [ ] `TASK-012` `AC-06` — Suporte exige caso ativo/justificativa/prazo e gera auditoria; coordenadas não aparecem em logs, métricas ou notificações.
- [ ] `TASK-012` `AC-08` — Testes das três origens, fila real, retenção, segurança e quality gates passam com evidências.

### TASK-014 (`GOLIVE-07`, `GOLIVE-14` e os demais itens desta task)

- [ ] `TASK-014` `RELEASE-02` — Criar Dockerfiles, incluindo `docker/site.Dockerfile`, e `compose.prod.yaml` com PostgreSQL, Redis, API, worker, site, web e admin, builds reproduzíveis, usuários mínimos, health/readiness, recursos, volumes e configuração por secrets; manter mobile fora da stack. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-14`)._
- [ ] `TASK-014` `RELEASE-03` — Implementar/validar `make prod`, `make prod-down`, `make prod-logs` e `make prod-ps`, com build, migration one-shot e rollout compatível; comprovar ausência de seed/reset e falha dos guards fora de desenvolvimento. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-14`)._
- [ ] `TASK-014` `RELEASE-04` — Validar migrations controladas em banco limpo e em upgrade com dados sintéticos, compatibilidade expand/contract, resultado observável e rollback de aplicação sem rollback destrutivo automático do banco.
- [ ] `TASK-014` `RELEASE-05` — Executar build/lint/typecheck/test/E2E completos e testes PostgreSQL/Redis/BullMQ reais em CI/staging para retries, backoff, delayed jobs, leases, concorrência, crash recovery, dead letters, isolamento de falhas, idempotência, inspeção operacional, fan-out de oportunidades e degradação de canais, comprovando a fila real exigida para release de produção.
- [ ] `TASK-014` `RELEASE-06` — Realizar revisão de segurança e LGPD: dependências/imagens, segredos, TLS, CORS/CSRF, sessões/RBAC/ownership, OTP, mídia/Spaces/CDN, tracking, geodados, créditos/planos, auditoria, inventário/base legal, direitos, retenção e procedimento de incidente.
- [ ] `TASK-014` `RELEASE-07` — Executar avaliação WCAG 2.2 AA e revisão visual/conteúdo contra `BRAND.md` e `DESIGN_SYSTEM.md` nas larguras representativas, cobrindo site/SEO/static-first, web/admin/mobile, agenda, lembretes, pedido aberto/oportunidades, perfil sem catálogo, preços fixo/from/range/on_request, carrinho WhatsApp/prévia/cópia, mídia/upload, página pública Pro/unclaimed, booking instantâneo/limites, localização/distância, selo Cliente Pro, contador/barra `X/5` e estados de crédito; home pública com promoções de pagos/gratuitos sem boost, privacidade inicial, paridade essencial, anti-padrões de IA e ausência de prova social fabricada; testar mobile/deep links e carga esperada, medindo Web Vitals, p95, degradação e comportamento sem canais externos.
- [ ] `TASK-014` `RELEASE-08` — Validar logs estruturados, métricas, traces e alertas com correlação mínima e sem dados sensíveis; ensaiar runbooks de fila acumulada, OTP abusivo, privacidade, disputa, correção de estado, indisponibilidade e suporte.
- [ ] `TASK-014` `RELEASE-09` — Configurar backups criptografados com retenção e objetivos de recuperação aprovados, restaurar PostgreSQL em ambiente isolado, validar Spaces/CDN/objetos/outbox, reaplicar supressões pendentes e documentar resultado/RPO/RTO.
- [ ] `TASK-014` `RELEASE-10` — Executar aceite integrado de release com operações, revisar ausência dos itens proibidos, resolver incidentes críticos, registrar go/no-go e evidências no changelog/roadmap; manter deploy remoto fora até decisão de provedor.
- [ ] `TASK-014` `AC-01` — A stack production-like sobe de forma reproduzível com PostgreSQL, Redis, API, worker, site, web e admin saudáveis e configuração mínima; `docker/site.Dockerfile` é validado, API/worker são separados e mobile não é serviço Compose.
- [ ] `TASK-014` `AC-02` — `make prod` executa build e migration one-shot controlada antes do rollout compatível, sem seed/reset e sem migração concorrente por réplica.
- [ ] `TASK-014` `AC-03` — Todos os quality gates e testes distribuídos passam com PostgreSQL/Redis/BullMQ reais; retries, delayed jobs, fan-out, isolamento de falhas, idempotência e inspeção operacional da fila são comprovados para release de produção, e nenhum aceite crítico depende somente de `inline` ou mocks.
- [ ] `TASK-014` `AC-04` — Revisão de segurança/LGPD não encontra falha crítica conhecida, segredo, OTP/token/coordenada em logs, mídia indevida ou retenção indefinida sem fundamento.
- [ ] `TASK-014` `AC-05` — Jornadas essenciais atendem WCAG 2.2 AA e metas de desempenho/confiabilidade medidas; a revisão visual/conteúdo de `AC-MVP-024`–`033` cobre site, paridade, agenda, lembretes, pedido aberto, prioridade, catálogo opcional, preços e carrinho WhatsApp, sem padrões genéricos de IA ou prova social fabricada, e falhas externas degradam apenas o canal afetado.
- [ ] `TASK-014` `AC-06` — Logs, métricas, traces e alertas sustentam diagnóstico e métricas do PRD sem conteúdo livre, contatos, mídia, coordenadas ou dados financeiros.
- [ ] `TASK-014` `AC-07` — Backup foi restaurado com sucesso em ensaio isolado documentado, com objetivos aprovados e reaplicação das supressões/opt-outs pertinentes.
- [ ] `TASK-014` `AC-08` — Suporte/moderação concluem exercícios de claims, privacidade, pagamento declarado, fila acumulada e cancelamento com tracking.
- [ ] `TASK-014` `AC-09` — Cada `AC-MVP-001`–`040` possui evidência verificável, incidentes críticos estão resolvidos e go/no-go é formal; deploy remoto continua separado e indeciso.
- [ ] `TASK-014` `AC-10` — Pedido aberto e ondas são validados end-to-end: matching para todos os elegíveis, inclusive sem catálogo, waves `priority` imediata/`standard` em 6h/fallback, 48h, projeção inicial sem dados proibidos, múltiplos quotes/um aceite, liberação/revogação de mídia/contato, fan-out idempotente e transparência sem ranking pago.
- [ ] `TASK-014` `AC-11` — Catálogo opcional, preços `fixed`/`from`/`range`/`on_request` e carrinho WhatsApp são aprovados: perfil sem itens, preço sob consulta, mensagem/limite de URL, ausência de order/review/pontos no handoff e pedido interno somente com total calculável.
- [ ] `TASK-014` `AC-12` — Mídia/Spaces/Sharp/WebP, página pública Pro/`unclaimed`, ranking com `1,25` pós-filtros, booking instantâneo/limites e localização/Haversine são validados end-to-end com evidências de segurança, privacidade, concorrência, acessibilidade e QA visual em staging production-like; nenhum dado privado vaza em DTO/log/CDN/página e nenhuma API paga é requisito.
- [ ] `TASK-014` `AC-13` — Créditos de ação unificados e `customer_pro` são validados end-to-end: saldo único cap 5 sem expiração individual, free 1 inicial +1 por nível 2–4, recarga única +3/mês-calendário UTC com um ou dois planos pagos (sem somar), consumo de 1 por request ou promoção em transação atômica/FIFO/idempotente, contador/barra `X/5` com ARIA, saldo zero, sem reembolso padrão/sem efeito em ranking e sem cupons/benefícios/early access.
- [ ] `TASK-014` `AC-14` — Promoções profissionais são validadas end-to-end: publicação sem aprovação/push de serviço, produto ou custom em perfil claimed/aprovado, duração 7/30, 5 ativas por perfil, consumo/rollback/retry, home pública de pagos/gratuitos com igual tratamento/posição sem boost/patrocínio, card gratuito com login para perfil/contato, estados expirados/removidos fora, denúncia/moderação auditada e acessibilidade; `apps/site` institucional não recebe promoções.

### TASK-021 (`GOLIVE-08` e `GOLIVE-11`)

- [ ] `TASK-021` `MEDIA-05` — Integrar `expo-image-manipulator`/`expo-image`: resize/compressão WebP, fallback JPEG/WebP Safari, HEIC no cliente, progresso, retry e preview. **Movido para a TASK-034 (`GOLIVE-11`).**
- [ ] `TASK-021` `AC-02` — WebP é entregue em tamanhos corretos sem upscale; fallback funciona e EXIF/GPS são removidos de toda imagem. **Movido para a TASK-034 (`GOLIVE-11`, fallback do cliente).**
- [ ] `TASK-021` `AC-04` — UI mobile/web, limites, erros e quality gates passam com evidências. **Movido para a TASK-034 (`GOLIVE-11` e `GOLIVE-08`).**

### TASK-022 (`GOLIVE-08`)

- [ ] `TASK-022` `LOCATION-04` — Implementar localização do cliente na busca (bairro/GPS efêmero com consentimento) e endereço protegido no pedido. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._
- [ ] `TASK-022` `AC-01` — Profissional cadastra localização por endereço/GPS/pin e distância funciona sem chamada paga em runtime. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._
- [ ] `TASK-022` `AC-04` — Testes de geo, privacidade e UI passam com evidências. _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._

### TASK-024 (`GOLIVE-12`)

- [ ] `TASK-024` `PROFILE-08` — Implementar fallback de mídia, acessibilidade, cache/SSR e métricas de busca sem dados sensíveis. **Movido para a TASK-034 (`GOLIVE-12`, métricas de busca e QA de acessibilidade).**
- [ ] `TASK-024` `PROFILE-10` — Executar E2E/quality gates e reconciliar docs com evidências. **Movido para a TASK-034 (`GOLIVE-12`, E2E e QA visual).**

### TASK-029 (`GOLIVE-08`)

- [ ] `TASK-029` `AC-05` — Denúncia e moderação posterior podem pausar/remover/endereçar com motivo e auditoria; UI é acessível (teclado, leitor de tela, foco, contraste, reduced motion) e quality gates/documentação passam com evidências. _Estado em 2026-12-17: denúncia, pausa e remoção auditadas estão cobertas; **leitor de tela real movido para a TASK-034 (`GOLIVE-08`)**._ _O que depende de você foi movido para a `TASK-034` (`GOLIVE-08`)._

### TASK-033 (`GOLIVE-06`)

- [ ] `TASK-033` `BILLING-08` — (parcial: chamadas de criação testadas; falta pagamento e webhook reais) Teste com a conta de desenvolvimento da AbacatePay e validação do payload real. **Movido para a TASK-034 (`GOLIVE-06`).**
- [ ] `TASK-033` `AC-05` — Quality gates passam e a documentação não afirma cobrança real sem teste real. **Quality gates passam (2026-12-17); o teste real foi movido para a TASK-034 (`GOLIVE-06`).**

## Critérios de aceite

- [ ] `AC-01` — Entregas reais de e-mail e WhatsApp funcionam e aparecem como `sent` apenas quando aceitas pelo fornecedor, sem dados sensíveis em logs.
- [ ] `AC-02` — `make test-queue` passa contra o Redis de CI/staging e o worker roda separado em produção.
- [ ] `AC-03` — Upload e variantes funcionam em produção com disco local, as imagens sobrevivem a uma atualização e são restauradas do backup, e derivados Pro somem na expiração. Spaces/CDN ficam fora até o ADR 0022 ser revisto.
- [ ] `AC-04` — Um pagamento de teste ativa o plano pelo webhook real, e o cancelamento encerra a renovação.
- [ ] `AC-05` — Smoke test do app em aparelho Android e revisão iOS registrados (leitor de tela recomendado).
- [ ] `AC-06` — Fotos de serviço e produto enviadas pelo app (compressão, progresso, repetição) e a página pública Pro revisadas em phone, tablet e desktop, com evidência registrada (`GOLIVE-11`, `GOLIVE-12`).
- [ ] `AC-08` — Push real (`TASK-042`): criar o projeto EAS (`eas init` grava o `projectId`), projeto Firebase com `google-services.json` no app e chave FCM V1 no EAS, conta Apple para iOS, `PUSH_DRIVER=expo` e um aviso recebido em aparelho.
- [ ] `AC-07` — Documentação e runbooks refletem o que foi realmente executado.

## Progress log

- `2026-12-17` — Task criada ao encerrar as tasks antigas. Tasks `006`, `007`, `013`, `021`, `023` e `024` encerradas com os itens externos listados aqui.
- `2026-12-18` — A pedido do usuário, o teste em produção e o que depende dele (aparelho, leitor de tela e decisões de produto) vieram para cá: `GOLIVE-14` a `GOLIVE-16` e o acréscimo ao `GOLIVE-08`. O desenvolvimento segue em `make dev`.
- `2026-12-22` — A pedido do usuário, todos os critérios ainda abertos das demais tasks (produção, contas, aparelhos, leitor de tela e decisões de produto) vieram para "Critérios transferidos". `RELEASE-01` ficou concluído na origem (`docs/RELEASE_MATRIX.md`). Uma construção de `make prod` foi iniciada e interrompida antes do fim: nada dela vale como evidência de `GOLIVE-14`.
- `2026-12-22` — Decisão do usuário: mídia em disco local também no início da produção (ADR 0022). `GOLIVE-05` e `AC-03` reescritos; menções a Spaces nos critérios transferidos valem quando o Spaces for retomado.
- `2026-12-22` — `GOLIVE-11`, parte de código: o envio de fotos no app mostra o percentual e repete até 3 vezes em queda de conexão ou erro `5xx` (`test/media-upload.test.ts`). Sem verificação em aparelho; câmera não foi incluída. O usuário decidiu que produção e o que depende dele não serão feitos agora.

## Evidências de conclusão

Pendentes.
