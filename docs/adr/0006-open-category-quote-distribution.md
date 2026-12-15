# ADR 0006: Pedido aberto por categoria e prioridade temporal

- **Status:** Accepted
- **Data:** 2026-12-14

## Contexto

O MVP original previa uma solicitação direta a um fornecedor e deixava múltiplos fornecedores em `R1+`. A operação precisa permitir que o cliente descreva um serviço por categoria e receba orçamentos de profissionais elegíveis, sem expor dados pessoais desnecessários e sem criar leilão público.

Profissionais com `professional_plus` devem receber oportunidades primeiro, mas o uso essencial gratuito não pode ser eliminado. O primeiro MVP ainda não terá cobrança automática de assinatura, então a prioridade precisa funcionar com concessões manuais ou promocionais ativas.

A decisão envolve matching, fan-out de notificações, privacidade progressiva, orçamentos concorrentes e justiça de distribuição. Ela não pode ser resolvida apenas por uma alteração de interface.

## Decisão

- `service_requests` passa a ter dois modos: `direct`, preservado para um fornecedor escolhido, e `open_category`, no qual o cliente escolhe categoria/serviço sem negócio inicial.
- O pedido aberto fica disponível por **48 horas** desde a criação, aceita orçamentos independentes de vários negócios e permite um único aceite.
- São elegíveis todos os negócios reivindicados, aprovados, ativos na cidade, com capability de serviço sob demanda, serviço ativo na categoria ou descendente, área compatível e preferência da categoria habilitada.
- Cada elegível recebe uma invitation durável; não há limite arbitrário de destinatários. O fan-out roda em worker e pode ser processado em lotes/backpressure, sem omitir convite elegível.
- Uma classificação de onda é materializada na criação: `priority` para `professional_plus` ativo no instante do request e `standard` para os demais.
- Convites `priority` ficam disponíveis em `t0`. `standard` fica em `t0 + 6h` quando existe ao menos um prioritário elegível, ou em `t0` quando nenhum prioritário é elegível.
- No MVP, `manual_grant` e `promotional_grant` ativos de `professional_plus` usam o mesmo direito da futura assinatura paga; a origem permanece auditável.
- A vantagem é **exclusivamente temporal**: não altera elegibilidade, preço, distância, reputação, ordem de propostas exibidas ao cliente ou decisão de aceite.
- O request aberto só expõe iniciais derivadas do cliente e bairro, além de categoria, descrição, urgência e janela. Cliente não possui avatar; nome completo, contato, endereço completo, coordenadas, fotos e áudio não são expostos antes do aceite.
- Após o aceite, cliente e negócio escolhido recebem dados completos e as ações de WhatsApp/e-mail autorizadas. Os demais convites/quotes são encerrados e perdem acesso. Não há chat interno.
- O evento de oportunidade é transacional e configurável por categoria/canal; a oportunidade permanece na caixa interna mesmo quando push/e-mail forem agrupados ou falharem.

## Alternativas consideradas

### Manter somente solicitação direta a um fornecedor

Preservaria o MVP mais simples, mas não atenderia o cliente que não sabe qual profissional escolher e limitaria a descoberta a uma busca manual.

### Enviar para todos os elegíveis imediatamente

Seria fácil de implementar, porém aumentaria spam, fadiga e concorrência desnecessária. A onda prioritária preserva uma vantagem de plano limitada e o fallback garante que ninguém espere quando não há prioritário.

### Limitar a um lote pequeno de destinatários

Reduziria volume, mas exigiria lógica de seleção, expansão e possível ranking pago ou aleatório. A decisão escolhida evita exclusão arbitrária e mantém todos os elegíveis.

### Dar exclusividade ou ranking de propostas ao profissional pago

Aumentaria a monetização, mas criaria pay-to-win, reduziria a confiança e poderia violar os limites de relevância. A prioridade foi limitada a 6 horas de antecedência.

### Leilão público ou comparação aberta de propostas

Exporia preços e concorrentes, incentivaria pressão de preço e criaria riscos de conluio. As propostas permanecem privadas entre cliente e negócio.

### Divulgar nome completo, endereço e mídia desde o início

Melhoraria a precisão do orçamento, mas ampliaria a exposição de dados pessoais. A decisão prioriza a privacidade e exige descrição textual detalhada; a mídia é liberada após a escolha.

## Consequências

### Positivas

- Cliente sem fornecedor definido consegue receber ofertas locais por categoria.
- Profissionais gratuitos continuam participando e recebem oportunidades quando o pedido segue aberto.
- A prioridade paga é simples, explicável e não exclui o uso gratuito.
- Dados pessoais e contato ficam protegidos até a decisão do cliente.
- O modelo suporta todas as categorias e mantém um único aceite.

### Negativas, riscos e custos

- Fan-out e agendamento de ondas exigem workers, idempotência, backpressure e testes com Redis/BullMQ real.
- Matching por categoria/área precisa de índices e manutenção de categorias para não gerar convites irrelevantes.
- Sem mídia/endereço antes do aceite, orçamentos podem ser mais aproximados.
- Bairro + descrição podem identificar uma pessoa em cidades pequenas; a interface precisa orientar contra dados pessoais no texto.
- A prioridade paga depende do módulo de planos e de uma comunicação transparente para não parecer leilão.

### Impacto na implementação e na operação

A fundação de cotações diretas continua em `TASK-009`. O pedido aberto, convites, matching, privacidade e múltiplos orçamentos pertencem a `TASK-017`; a prioridade temporal e os jobs de 6 horas pertencem a `TASK-018`, que depende de planos/entitlements. A release de produção depende das duas tasks e não pode ser fechada apenas com o fluxo direto.

## Referências

- [PRD](../../PRD.md)
- [ARCHITECTURE](../../ARCHITECTURE.md)
- [DATABASE_SCHEMA](../../DATABASE_SCHEMA.md)
- [DESIGN_SYSTEM](../DESIGN_SYSTEM.md)
- [ROADMAP](../ROADMAP.md)
- [TASK-017](../tasks/TASK-017-open-category-quote-requests.md)
- [TASK-018](../tasks/TASK-018-priority-quote-waves.md)
- [TASK-019](../tasks/TASK-019-open-quote-request-planning.md)
