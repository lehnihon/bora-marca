---
task_id: TASK-034
title: Go-live with real accounts and end-to-end verification
status: backlog
phase: PHASE-014
depends_on:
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
5. - [ ] `GOLIVE-05` (V+C) — **Mídia (DigitalOcean Spaces + CDN):** Space privado e público, lifecycle, `SpacesObjectStorage` exercitado contra um Space real, `CdnPurgePort` real e purge dos derivados Pro na expiração. Origem: `TASK-021` `MEDIA-02`, `MEDIA-07`, `MEDIA-08`; `TASK-024` `PROFILE-06`; `TASK-013` `PLAN-08`, `AC-10`.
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

## Critérios de aceite

- [ ] `AC-01` — Entregas reais de e-mail e WhatsApp funcionam e aparecem como `sent` apenas quando aceitas pelo fornecedor, sem dados sensíveis em logs.
- [ ] `AC-02` — `make test-queue` passa contra o Redis de CI/staging e o worker roda separado em produção.
- [ ] `AC-03` — Upload, variantes públicas e purge funcionam contra Spaces/CDN reais, e derivados Pro somem na expiração.
- [ ] `AC-04` — Um pagamento de teste ativa o plano pelo webhook real, e o cancelamento encerra a renovação.
- [ ] `AC-05` — Smoke test do app em aparelho Android e revisão iOS registrados (leitor de tela recomendado).
- [ ] `AC-06` — Fotos de serviço e produto enviadas pelo app (compressão, progresso, repetição) e a página pública Pro revisadas em phone, tablet e desktop, com evidência registrada (`GOLIVE-11`, `GOLIVE-12`).
- [ ] `AC-07` — Documentação e runbooks refletem o que foi realmente executado.

## Progress log

- `2026-12-17` — Task criada ao encerrar as tasks antigas. Tasks `006`, `007`, `013`, `021`, `023` e `024` encerradas com os itens externos listados aqui.
- `2026-12-18` — A pedido do usuário, o teste em produção e o que depende dele (aparelho, leitor de tela e decisões de produto) vieram para cá: `GOLIVE-14` a `GOLIVE-16` e o acréscimo ao `GOLIVE-08`. O desenvolvimento segue em `make dev`.

## Evidências de conclusão

Pendentes.
