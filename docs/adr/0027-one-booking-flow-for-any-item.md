# ADR 0027 — Um fluxo só para qualquer item

- **Status:** Accepted
- **Data:** 2026-12-29

## Contexto

Serviço se marcava num fluxo e produto se pedia em outro, com carrinho próprio e dois formulários de finalização. Um horário aceitava um item só, sem quantidade. O pagamento é sempre feito fora da plataforma, então a diferença não tinha razão para aparecer a quem compra.

## Decisão

- Uma sequência para qualquer item (`book` ou `order`): itens com quantidade, dia, horário e confirmação.
- Carrinho com algum item que tem duração cria um `appointment`, confirmado na hora, com uma linha por item em `appointment_items`; produto entra como extra, sem tempo. Só com itens sem duração, cria um `order`, que o negócio confirma; a plataforma não define forma de entrega, combinada pelo WhatsApp.
- A duração é a soma de duração × quantidade; o profissional precisa fazer todos os itens com duração. Total com item sem preço definido aparece como “a combinar”, nunca zero.
- Carrinho só de produtos com preço não fixo continua indo para o WhatsApp (`FR-ORDER-002`).
- O pedido passa a exigir um horário livre dentro do expediente e da antecedência.
- `quote` continua sendo orçamento.

## Consequências

A tela “Montar pedido” deixa de existir; os endereços antigos levam ao fluxo novo. As colunas de item de `appointments` guardam o resumo do carrinho. Os limites de marcação não mudam. Um app instalado antes desta mudança precisa de novo build.
