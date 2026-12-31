# ADR 0013: Créditos unificados e promoções de profissionais

- **Status:** Accepted
- **Data:** 2026-12-14
- **Alterado por:** [ADR 0029](0029-plan-tiers-and-monthly-credits.md) (entrada mensal do cliente)

## Contexto

O ADR 0012 criou créditos específicos para cotações de cliente e removeu cupons/benefícios de parceiros e early access. A evolução seguinte pediu que profissionais também pudessem publicar promoções de serviços ou produtos na home pública de clientes, com regras semelhantes às cotações.

Manter dois tipos de crédito (`quote_credit_*` e `promotion_credit_*`) adicionaria complexidade desnecessária. A decisão é unificar a moeda de crédito em uma única carteira por usuário, usada tanto para solicitar cotação quanto para publicar promoção. Como o mesmo usuário pode ser cliente e profissional, o saldo único evita duplicidade e segue a mesma progressão de níveis.

## Decisão

### Saldo único

- Existe **um saldo de créditos por conta de usuário** (`credit_grants`/`credit_consumptions`), com teto total de **5 créditos**.
- Todo usuário recebe **1 crédito inicial permanente**, uma única vez. Cada novo nível 2–4 concede **+1 crédito permanente**, uma única vez, sem substituição; queda de nível não revoga crédito, salvo fraude/ajuste auditado. Não há cota mensal no `free`. Desde a `TASK-050` há um 5º nível: a faixa passa a ser 2–5, com o mesmo teto 5.
- Enquanto houver ao menos um plano pago ativo (`customer_pro` ou `professional_plus`), o usuário recebe **uma única recarga mensal de +3 créditos por mês-calendário UTC**, independentemente de ter os dois planos. A recarga só adiciona a diferença até o teto de 5; crédito excedente é descartado, sem saldo pendente ou acima do teto.
- Créditos **não expiram individualmente** enquanto a conta estiver ativa; o teto de 5 impede acúmulo. Créditos do `professional_plus` são creditados no `user_id` titular da concessão e podem ser usados em qualquer negócio onde esse usuário tenha membership autorizado.
- **Consumo:** 1 crédito por `service_request` submetido (`direct`/`open_category`) ou por promoção publicada. Consumo e ação ocorrem na mesma transação, com lock/idempotência e ordem FIFO determinística entre lotes ativos; rascunho não consome, erro técnico/validação não consome e não há devolução padrão após envio/publicação/pausa/encerramento, salvo ajuste administrativo auditado por erro comprovado da plataforma.
- Créditos não são vendáveis, transferíveis, convertíveis em dinheiro, usados como pagamento ou capazes de alterar busca, propostas, agenda ou ranking.
- O contador/barra do app exibe um único saldo `X/5` (barra apenas quando há recarga mensal ativa), próxima recarga e motivo de bloqueio; não há contador separado de cotação e promoção.

### Promoções profissionais

- Profissional com perfil `claimed`/aprovado e cidade ativa pode publicar promoção de:
  - um serviço ativo do seu catálogo;
  - um produto ativo do seu catálogo;
  - uma oferta customizada, com título, descrição, categoria obrigatória e termos opcionais.
- Promoção tem imagem opcional reaproveitada de mídia aprovada do negócio/item, duração padrão de **7 dias** (máximo **30 dias**), sem renovação automática, e limite de **5 promoções ativas por perfil** ao mesmo tempo. Publicar consome 1 crédito; pausar/encerrar/expirar não devolve o crédito.
- Não há aprovação prévia: a publicação é imediata após validação de elegibilidade, item/categoria e conteúdo. Denúncia e moderação posterior podem pausar ou remover promoções com auditoria.
- A promoção é exibida na **home pública de clientes** (`apps/web`/app), em seção própria identificada como “Promoção”; `apps/site` institucional não recebe promoções.
- Promoções de perfis pagos e gratuitos têm o **mesmo tratamento, ordem orgânica/cronológica e posição**, sem “patrocinado”, leilão ou boost por plano. `unclaimed`, suspensos, inativos e expirados não entram.
- Promoção de perfil gratuito pode aparecer como card/detalhe público com nome do negócio, oferta e categoria, mas perfil completo, catálogo e contato continuam exigindo login; é uma exceção explícita e limitada à regra de visibilidade de perfil gratuito.
- **Sem push** e sem notificação em massa de promoções; o cliente descobre pela home. Não há cupom, código promocional, checkout ou pagamento pela plataforma; pagamento segue direto entre cliente e profissional.

## Alternativas consideradas

### Manter créditos separados para cotação e promoção

Seria mais isolado, mas duplicaria regras de concessão, consumo, teto, contador e UI para o mesmo usuário. A carteira única reduz estados e explica melhor o valor do plano.

### Saldo único com expiração individual dos lotes

Exigiria lotes com validade e UI mais complexa; o teto de 5 e a recarga limitada já controlam acúmulo e spam. A ausência de expiração individual foi escolhida para simplificar.

### Dar +3 por cada plano ativo

Um usuário com `customer_pro` e `professional_plus` receberia +6 por mês, aumentando o estoque e a complexidade de consumo. A recarga única de +3 por usuário/mês mantém o teto e a previsibilidade.

### Promoção como anúncio pago ou com posição privilegiada

Daria mais receita, mas violaria a ausência de publicidade/leilão e o ranking transparente. O plano só aumenta a capacidade de publicar, não a posição na home.

### Aprovação prévia de toda promoção

Reduziria risco de conteúdo, mas criaria fila operacional e atraso para o profissional. Publicação imediata com denúncia/moderação posterior foi escolhida para o MVP.

## Consequências

### Positivas

- Uma única explicação de créditos para cliente e profissional: 1 inicial, +1 por nível, +3/mês no pago, teto 5.
- Menos tabelas, contadores e telas duplicadas; evolução mais simples para futuras ações.
- Profissionais ganham canal de promoção sem cupom, sem pagamento intermediado e sem comprar ranking.
- Home pública com promoções de pagos e gratuitos em igualdade, sujeita a limites de uso.

### Negativas, riscos e custos

- O teto de 5 e a recarga +3 exigem definir claramente o descarte do excedente e a ausência de crédito pendente.
- O saldo por usuário pode ser usado em qualquer negócio autorizado; auditoria e membership precisam impedir uso indevido por terceiros.
- Promoções públicas de perfis gratuitos ampliam a exposição além da página de perfil, exigindo regra explícita de login para catálogo/contato.
- Publicação sem aprovação prévia exige denúncia, moderação posterior e limites de conteúdo/uso.
- A home pública precisa de ordenação justa e limite de inventário para não virar publicidade ou saturar clientes.

### Impacto na implementação e na operação

`TASK-028` registra o planejamento; `TASK-029` implementa promoções e home pública; `TASK-027` é atualizada para o motor de créditos unificado/contador; `TASK-011`/`TASK-013`/`TASK-014`/`TASK-009`/`TASK-017`/`TASK-026` são reconciliadas. Nenhum runtime é implementado por este ADR.

## Referências

- [PRD](../../PRD.md)
- [ARCHITECTURE](../../ARCHITECTURE.md)
- [DATABASE_SCHEMA](../../DATABASE_SCHEMA.md)
- [DESIGN_SYSTEM](../DESIGN_SYSTEM.md)
- [ROADMAP](../ROADMAP.md)
- [ADR 0012](0012-customer-pro-plan-and-quote-credits.md)
- [TASK-028](../tasks/TASK-028-unified-credits-and-promotions-planning.md)
- [TASK-029](../tasks/TASK-029-professional-promotions-and-public-home.md)
