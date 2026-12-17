# ADR 0018: Cobrança recorrente dos planos pela AbacatePay

- **Status:** Accepted
- **Data:** 2026-12-17

## Contexto

Até aqui `professional_plus` e `customer_pro` só existiam por concessão manual, e o PRD vetava cobrança automática de assinatura no primeiro `MVP`. O produto decidiu cobrar os dois planos, com valor editável pelo admin, usando a API v2 da AbacatePay. O `FR-SUBSCRIPTION-008` já previa a cobrança automática de assinaturas, e somente delas, para uma versão posterior.

## Decisão

- Só a mensalidade dos planos é cobrada. Continuam proibidos gateway, split, custódia, taxa transacional ou qualquer cobrança sobre a contratação entre cliente e profissional.
- Assinatura recorrente **mensal**, por cartão ou PIX Automático, em checkout **hospedado** pela AbacatePay. A plataforma nunca recebe, trafega nem guarda dados de cartão.
- Atrás de `PaymentProviderPort`, com adapter `abacatepay` e adapter `memory` (testes e ambiente local sem conta). A chave (`ABACATEPAY_API_KEY`) vem só de variável de ambiente; chave `abc_dev_` é recusada em produção.
- Preço por plano em `plan_prices` (centavos, BRL), editável só por `admin`, com histórico. Uma edição cria um novo produto no provedor e vale **apenas para novas assinaturas**; quem já assina mantém o valor (`subscriptions.plan_price_id`).
- O estado da assinatura vem do webhook (`subscription.completed|renewed|payment_failed|cancelled`), verificado por segredo e assinatura sobre o corpo bruto e deduplicado pelo `id` do evento. Um sweep reconcilia com o provedor. `checkout.completed` é ignorado para não contar duas vezes.
- Falha de cobrança grava `payment_failed_at` e a assinatura segue vigente até o fim do período já pago; não existe status novo, e a vigência continua decidida pela data. Cancelar grava `cancel_requested_at`: o direito segue até o fim do período e não renova. O webhook chega em `/api/webhooks/abacatepay`, fora de `/api/v1`, com corpo cru.
- Concessões manuais e promocionais continuam existindo e convivem com as pagas (uma vigente por titular/negócio).

## Consequências

- O PRD, o AGENTS e o schema deixam de proibir a mensalidade; o veto a gateway de contratação permanece.
- Faltam, antes de produção: conta e chave `abc_prod_`, assinaturas habilitadas na conta, webhook HTTPS público cadastrado e validação do payload real dos eventos (a documentação não detalha `data`).
- Reembolso de mensalidade fica manual, pelo painel da AbacatePay.
