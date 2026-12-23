# ADR 0007: Catálogo opcional, preço de referência e carrinho WhatsApp-first

- **Status:** Accepted; separação serviço/produto e opções substituídas pelo [ADR 0024](0024-unified-catalog-items.md)
- **Data:** 2026-12-14

## Contexto

O catálogo híbrido é central para descoberta e contratação, mas parte dos profissionais locais não mantém serviços ou produtos estruturados. Exigir item ativo para qualquer contato reduz a oferta e força a criação de itens fictícios.

O preço também estava rígido: serviços agendados/produtos exigiam número ou estimativa, e produtos não podiam ser “sob consulta”. A operação precisa de referências de preço flexíveis sem transformar a plataforma em processador de pagamento.

Para produtos, o fluxo precisa terminar preferencialmente no WhatsApp comercial, com uma mensagem pronta de itens. Ao mesmo tempo, quando existe total calculável, o pedido interno preserva estados, histórico e avaliação.

## Decisão

- Perfil `claimed`/aprovado pode existir **sem catálogo**. Categorias de serviço declaradas em `business_quote_categories` permitem receber pedidos de orçamento diretos/abertos conforme cidade, área e preferências.
- Perfil sem item não recebe booking interno sem serviço compatível nem carrinho/pedido interno sem produto compatível.
- WhatsApp comercial direto no perfil é permitido sem catálogo, orçamento ou pedido, com contexto mínimo; abrir o atalho não confirma envio/leitura/pagamento.
- O catálogo suporta `price_type` `fixed`, `from`, `range` e `on_request`, com mínimo/máximo, moeda e nota. Preço é referência pública, não cobrança nem confirmação financeira.
- Serviço agendado aceita preço `on_request`; valor ou faixa não bloqueiam envio, confirmação, execução ou conclusão. Pagamento ocorre diretamente entre as partes.
- Produto `fixed` pode seguir pedido interno. Produtos `from`, `range` e `on_request` podem aparecer no catálogo e no carrinho com valor de referência/“a confirmar”, mas não habilitam pedido interno sem total calculável.
- O carrinho tem **WhatsApp como finalização principal**: mensagem estruturada com negócio, itens, opções, quantidades, observações, fulfillment e preços somente quando conhecidos. Para URL longa, oferece cópia/compartilhamento nativo.
- `cart_handoff` não cria `orders`, não reserva estoque/capacidade, não transita estado e não gera review/pontos. O pedido interno é uma ação secundária, oferecida somente quando todos os itens/opções têm preço efetivo calculável; esse caminho preserva orders, snapshots, estados e review.
- Nenhum preço é convertido em zero quando ausente. Nenhum pagamento é processado, tokenizado, dividido ou custodiado.

## Alternativas consideradas

### Exigir catálogo para todo perfil profissional

Simplificaria o matching por serviço, mas excluiria profissionais que trabalham por contato e criaria pressão para itens fictícios. Foi rejeitado.

### Manter somente WhatsApp e remover o pedido interno

Seria simples, porém eliminaria histórico estruturado, estados, confirmação, avaliação e pontos nos casos em que o catálogo possui preço calculável. A opção híbrida preserva ambos.

### Preço sempre obrigatório

Melhoraria previsibilidade, mas impediria serviços personalizados, obras e encomendas sob consulta. Preço de referência opcional atende sem prometer cobrança.

### Preço como pagamento ou garantia de valor final

Criaria expectativa de checkout, cobrança e responsabilidade financeira que o produto não oferece. Foi rejeitado; pagamento permanece externo.

### Criar pedido automaticamente ao clicar em WhatsApp

Confundiria clique com envio, aceite ou pedido e produziria estados falsos. O clique é apenas handoff externo.

## Consequências

### Positivas

- Profissionais sem catálogo continuam descobertos e podem receber orçamentos e contato.
- Preço se adapta a serviços e produtos sem transformar a plataforma em gateway.
- O carrinho reduz fricção com uma mensagem pronta.
- O pedido interno permanece disponível quando há dados suficientes para um total confiável.
- Estados, review e pontos não são atribuídos a interações externas não observáveis.

### Negativas, riscos e custos

- Mensagens de WhatsApp podem ficar longas e exigir fallback de cópia.
- Perfis sem catálogo exigem matching por categorias declaradas para não receber leads irrelevantes.
- Preço ausente ou faixa pode reduzir comparação; a interface deve explicar a diferença.
- `cart_handoff` não gera prova de envio, pedido ou pagamento e não pode ser usado como receita.
- A oferta de pedido interno varia conforme o preço; o cliente precisa entender por que um carrinho só tem WhatsApp.

### Impacto na implementação e na operação

`TASK-005` implementa categorias/preço flexível; `TASK-008` aceita preço de referência no booking; `TASK-010` implementa o carrinho híbrido; `TASK-017` faz matching de perfis sem catálogo; `TASK-014` exige evidências de `AC-MVP-031`–`033`. Nenhum desses itens é runtime por este ADR.

## Referências

- [PRD](../../PRD.md)
- [ARCHITECTURE](../../ARCHITECTURE.md)
- [DATABASE_SCHEMA](../../DATABASE_SCHEMA.md)
- [DESIGN_SYSTEM](../DESIGN_SYSTEM.md)
- [ROADMAP](../ROADMAP.md)
- [TASK-020](../tasks/TASK-020-optional-catalog-and-whatsapp-commerce-planning.md)
