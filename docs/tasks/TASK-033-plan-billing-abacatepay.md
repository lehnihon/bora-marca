---
task_id: TASK-033
title: Plan billing with AbacatePay
status: done
phase: PHASE-013
depends_on:
  - TASK-013
requirements:
  - FR-SUBSCRIPTION-002
  - FR-SUBSCRIPTION-003
  - FR-SUBSCRIPTION-008
  - FR-ADMIN-006
implementation_status: completed
branch_suggestion: feat/TASK-033-plan-billing-abacatepay
---

# TASK-033 — Plan billing with AbacatePay

## Objetivo

Cobrar `professional_plus` (por negócio) e `customer_pro` (por usuário) com assinatura mensal recorrente na AbacatePay, com preço editável pelo admin ([ADR 0018](../adr/0018-recurring-plan-billing-with-abacatepay.md)).

## Contexto

Os planos eram só concessão manual. O produto aprovou a cobrança da mensalidade; contratação entre cliente e profissional continua sem intermediação.

## Dependências

- [TASK-013](TASK-013-subscriptions-and-entitlements.md): planos, concessões e direitos.

## Escopo

- Tabelas `plan_prices`, `billing_checkouts`, `billing_webhook_events`, `provider_customers` e colunas de provedor em `subscriptions` (`past_due`, source `paid`).
- `PaymentProviderPort` com adapters AbacatePay e memória; checkout hospedado; webhook verificado e idempotente; cancelamento; reconciliação.
- Tela admin de preços; telas web e mobile de planos (assinar, estado, cancelar).

## Não escopo

- Plano anual, troca de plano, cupons, reembolso automático, nota fiscal, preço retroativo para assinantes ativos.

## Requisitos e referências

- [PRD](../../PRD.md#913-planos-e-assinaturas), [ADR 0018](../adr/0018-recurring-plan-billing-with-abacatepay.md), [ADR 0013](../adr/0013-unified-credits-and-professional-promotions.md).

## Passos de implementação

1. - [x] `BILLING-01` — ADR, PRD, AGENTS e schema reconciliados.
2. - [x] `BILLING-02` — Migration e schema de cobrança.
3. - [x] `BILLING-03` — Port, adapters e variáveis de ambiente.
4. - [x] `BILLING-04` — Checkout, webhook, cancelamento e reconciliação.
5. - [x] `BILLING-05` — Preço editável pelo admin com auditoria e histórico.
6. - [x] `BILLING-06` — Tela admin de preços.
7. - [x] `BILLING-07` — Telas web e mobile de planos.
8. - [ ] `BILLING-08` — (parcial: chamadas de criação testadas; falta pagamento e webhook reais) Teste com a conta de desenvolvimento da AbacatePay e validação do payload real. **Movido para a TASK-034 (`GOLIVE-06`).**

## Critérios de aceite

- [x] `AC-01` — Webhook com segredo ou assinatura inválidos é recusado, e o mesmo evento duas vezes não duplica efeito.
- [x] `AC-02` — Pagamento confirmado ativa o direito; falha mantém até o fim do período; cancelamento encerra a renovação.
- [x] `AC-03` — Mudar o preço não altera quem já assina; só `admin` altera.
- [x] `AC-04` — Nenhum dado de cartão, chave ou segredo em banco, log ou bundle.
- [ ] `AC-05` — Quality gates passam e a documentação não afirma cobrança real sem teste real. **Quality gates passam (2026-12-17); o teste real foi movido para a TASK-034 (`GOLIVE-06`).**

## Progress log

- `2026-12-17` — Implementado: ADR 0018; migration `0034` (`plan_prices`, `billing_checkouts`, `billing_webhook_events`, `provider_customers`, colunas em `subscriptions`); módulo `billing` (porta, adapters AbacatePay e memória, serviço, webhook em `/api/webhooks/abacatepay`, sweep de reconciliação); `GET/PUT /admin/plan-prices`; `GET /billing/plans`, `POST /billing/checkout`, `POST /billing/subscriptions/:id/cancel`; `GET /me/plan` com estado de cobrança. Telas: admin "Preços dos planos", web `/account/plan` e app `/plan`. Evidências: `billing.test.ts` (11 testes com PostgreSQL real: preço só do admin, mínimo R$ 1,00, checkout idempotente, segredo inválido 401, evento repetido sem duplicar, ativação, preço novo sem afetar assinante, cobrança recusada mantém o direito, cancelamento só do titular, plano por negócio, vencimento por data, falha do provedor 503 sem pendência), `abacatepay-payment-provider.test.ts` (segredo, HMAC, tradução do evento, erro sem vazar chave/e-mail), testes web, mobile e admin. `AC-04`: nenhum campo de cartão existe; a chave só vem de `ABACATEPAY_API_KEY`. Decisão: sem status `past_due` (usa `payment_failed_at`). Abertos: `BILLING-08` (webhook real com URL pública e payload real dos eventos; a assinatura HMAC com a chave pública da AbacatePay depende de `ABACATEPAY_WEBHOOK_PUBLIC_KEY`) e `AC-05`.
- `2026-12-17` — `BILLING-08` parcial: com a chave de desenvolvimento (`abc_dev_`, só em variável de ambiente), uma chamada real à API v2 criou produto mensal, cliente e checkout de assinatura (`POST /products/create`, `/customers/create`, `/subscriptions/create`, todos HTTP 200) e o checkout devolveu `url` em `app.abacatepay.com/pay/…`, `externalId` e `nextChargeAt`, confirmando os campos que o adapter usa. **Não verificado**: pagamento de teste, webhook real e o formato de `data` dos eventos `subscription.*` (o extrator é defensivo e deve ser ajustado com o payload real).
- `2026-12-17` — Task criada após decisão de produto do usuário (mensal, recorrente, preço só para novas assinaturas).

## Evidências de conclusão

Movidos para a TASK-034 (`GOLIVE-06`): `BILLING-08` e `AC-05`, que dependem de URL pública para o webhook e de um pagamento de teste feito por você.
