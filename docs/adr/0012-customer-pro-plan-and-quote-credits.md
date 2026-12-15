# ADR 0012: Plano Cliente Pro, créditos de cotação e simplificação dos planos

- **Status:** Superseded
- **Data:** 2026-12-14
- **Superseded por:** [ADR 0013](0013-unified-credits-and-professional-promotions.md)

## Contexto

O Bora Marca monetiza apenas com planos; os pagamentos das contratações são combinados e realizados diretamente entre cliente e profissional. Todo usuário começa em `free`, e o MVP não possui cobrança automática de assinatura (`FR-SUBSCRIPTION-008` permanece `R1+`).

O desenho anterior previa `customer_club` com clube de benefícios, cupons de parceiros, resgates e antecipação de agenda. Isso aumentava o escopo operacional, criava uma segunda fonte de valor fora dos planos e não resolvia a principal necessidade de controle do cliente: limitar o volume de solicitações de orçamento sem transformar o uso essencial em recurso pago.

A decisão aprovada é simplificar o plano do cliente e usar créditos de cotação como benefício principal.

## Decisão

### Plano do cliente

- Renomear `customer_club` para **`customer_pro`**, com nome visível **“Cliente Pro”**. `professional_plus` permanece o plano do profissional.
- O `customer_pro` é concedido manual ou promocionalmente no MVP, com vigência e auditoria, sem preço ou renovação automática.
- O selo “Cliente Pro” é derivado de assinatura ativa e aparece **apenas no perfil do cliente**. Ele não é “Verificado”, não garante pagamento, não aparece a profissionais antes do aceite e não altera busca, propostas ou ranking.

### Créditos de cotação

- Todo usuário recebe **1 crédito inicial permanente**, uma única vez, sem cota mensal e sem expiração.
- Cada novo nível conquistado concede **+1 crédito permanente**, uma única vez por nível, sem substituir os anteriores. Os níveis 2, 3 e 4 adicionam um crédito cada; a queda posterior de nível não revoga créditos já adquiridos, salvo fraude comprovada ou ajuste administrativo auditado dos créditos não usados.
- O `customer_pro` adiciona **5 créditos mensais por período renovado**, configuráveis em `monthly_quote_quota`. O lote mensal **não acumula**, tem teto de 5 por período e expira no fim do período. A renovação emite novo lote apenas para o novo período.
- Cada `service_request` submetido — `direct` ou `open_category` — consome **1 crédito**, independentemente da quantidade de profissionais convidados ou de propostas recebidas. A criação do request, o consumo e o incremento do saldo ocorrem na mesma transação, com lock e idempotência.
- A ordem de consumo é: primeiro créditos mensais ativos (por `expires_at` mais próximo), depois créditos permanentes.
- Erro de validação ou falha técnica não consome crédito. Cancelamento, expiração ou recusa após o envio não devolve o crédito por padrão; somente ajuste administrativo auditado pode compensar erro comprovado da plataforma ou revogar crédito não usado em fraude.
- Créditos são pessoais, não transferíveis, não vendáveis, não convertíveis em dinheiro e não alteram ranking, prioridade ou elegibilidade.
- O contador e a barra `5/5` do app derivam dos lotes e consumos, não de um saldo mutável paralelo. A barra representa apenas a cota mensal do `customer_pro`; créditos permanentes aparecem em contador separado.

### Remoções definitivas do MVP

- Não existem cupons, `partner_coupon`, `benefit_campaigns`, `benefit_redemptions`, resgates de pontos por bens/serviços ou campanhas de benefícios de parceiros.
- Não existem alertas de novas vagas, acesso antecipado de agenda ou antecipação de 24 horas para cliente. A parte de `temporary_unlock` que liberava antecipação ao cliente é removida; a liberação temporária de 2 fotos adicionais de fornecedor permanece.
- Pontos servem a níveis, selos e critérios de progresso; não têm valor financeiro e não podem ser resgatados por cupons, créditos ou dinheiro.

## Alternativas consideradas

### Manter cupons e benefícios de parceiros

Aumentaria a oferta percebida, mas exigiria operação de parceiros, estoque, termos e resgates, além de misturar a monetização por planos com descontos de terceiros. Foi rejeitado.

### Cota mensal para o plano gratuito

Reduziria abuso, mas transformaria um limite recorrente em barreira permanente ao uso essencial. O crédito inicial único e os créditos permanentes por nível preservam o teste gratuito e recompensam participação sem mensalidade.

### Cota mensal acumulável

Permitiria estoque de solicitações e aumentaria o risco de spam e de uso oportunista. O teto de 5 por período, sem rollover, limita o volume e mantém o benefício previsível.

### Acesso antecipado a novas vagas

Criaria diferenciação difícil de explicar, exigiria opt-in de fornecedores e regras de liberação de horários, e poderia parecer privilégio sobre reservas existentes. Foi removido do MVP.

### Selo “Verificado” para o cliente pagante

Confundiria assinatura com verificação de identidade e poderia sugerir garantia de pagamento. O selo “Cliente Pro” é apenas contexto de plano e não substitui verificação cadastral.

## Consequências

### Positivas

- Regra de cotação simples, explicável e mensurável: 1 inicial, +1 por nível, 5 mensais no Cliente Pro.
- O limite evita spam e mantém o uso essencial gratuito.
- O `customer_pro` tem benefício concreto e fácil de exibir no app, sem depender de cupons ou parceiros.
- A remoção de campanhas/resgates reduz entidades, jobs, telas administrativas e riscos de abuso.
- Consumo atômico e lotes imutáveis permitem auditoria e testes de concorrência.

### Negativas, riscos e custos

- O cliente precisa entender a diferença entre crédito permanente e cota mensal; a UI deve mostrar os dois saldos separados e o motivo de bloqueio.
- A cota mensal exige disciplina de renovação/período e testes de idempotência para não duplicar lotes.
- A remoção de cupons/benefícios de parceiros e early access altera requisitos, schema e tasks existentes, exigindo reconciliação ampla.
- O selo Cliente Pro não comprova pagamento; profissionais ainda dependem do acordo direto e das regras existentes.

### Impacto na implementação e na operação

`TASK-026` registra o planejamento documental; `TASK-027` implementa créditos, consumo e contador. `TASK-013` mantém planos/entitlements, `monthly_quote_quota = 5` e selo; `TASK-011` fornece níveis e eventos de level-up sem cupons; `TASK-009`/`TASK-017` têm a submissão integrada ao consumo em `TASK-027`; `TASK-014` exige evidências de `AC-MVP-039`. Nenhum runtime é implementado por este ADR.

## Referências

- [PRD](../../PRD.md)
- [ARCHITECTURE](../../ARCHITECTURE.md)
- [DATABASE_SCHEMA](../../DATABASE_SCHEMA.md)
- [DESIGN_SYSTEM](../DESIGN_SYSTEM.md)
- [ROADMAP](../ROADMAP.md)
- [TASK-026](../tasks/TASK-026-customer-pro-and-quote-credits-planning.md)
- [TASK-027](../tasks/TASK-027-quote-credit-quota-and-counter.md)
