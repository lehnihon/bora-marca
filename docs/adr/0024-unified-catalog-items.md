# ADR 0024: Serviços e produtos viram um único "Item" de catálogo

- **Status:** Accepted
- **Data:** 2026-12-23

## Contexto

O catálogo tinha duas abas, dois formulários, duas APIs e duas tabelas (`services` e `products`). Testando o app, o usuário considerou a separação complexa demais para o profissional.

## Decisão

- Existe uma só entidade, `items`, com uma ação: `book` (marca horário), `quote` (pede orçamento) ou `order` (faz um pedido).
- Saem os extras de produto: variações, retirada/entrega, preparo, antecedência/encomenda (`preorder`), corte diário, capacidade diária e "disponível agora". Observações vão na descrição.
- `order` entra no carrinho; pedido interno só com preço `fixed` (ADR 0007). O pedido interno é para retirada; entrega se combina pelo WhatsApp.
- Categorias `service` e `product` viram o tipo `item`; `business` continua.
- Promoções passam a `item` ou `custom`; fotos passam a `item_photo`.
- A API `/businesses/:businessId/items` substitui `/services` e `/products`.

## Alternativas consideradas

Unificar só nas telas reduziria o risco, mas manteria a duplicação no código. Sem dados reais em produção, agora é o momento mais barato para unificar também o banco e a API.

## Consequências

- Cadastro e código menores; perde-se variação estruturada, antecedência e capacidade.
- Um APK anterior deixa de funcionar no catálogo até um novo build.
- Substitui, no ADR 0007, a separação entre serviço e produto e as opções de produto. O restante do ADR 0007 continua válido.

## Referências

- [ADR 0007](0007-optional-catalog-and-whatsapp-commerce.md)
- [TASK-039](../tasks/TASK-039-unified-catalog-items.md)
