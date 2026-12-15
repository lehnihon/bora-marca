# ADR 0009: Página pública profissional, visibilidade e ranking

- **Status:** Accepted
- **Data:** 2026-12-14

## Contexto

Perfis profissionais precisam ser encontrados e compartilhados fora da plataforma, mas o produto não pode transformar perfis importados em propaganda gratuita completa nem esconder oferta legítima de clientes autenticados. O plano `professional_plus` deve ter valor perceptível sem comprar posição que ignore relevância, distância, disponibilidade ou moderação.

A busca anterior mencionava destaque orgânico limitado, mas não definia exatamente quem vê o quê, como o perfil incompleto aparece ou como a expiração revoga o benefício. Também havia risco de confundir avaliações com critério dominante ou gamificação com ranking pago.

## Decisão

### Visibilidade

- Visitante sem login vê somente **páginas públicas completas de negócios `professional_plus` ativos** e **páginas mínimas de perfis `unclaimed` reivindicáveis**. Não vê perfil gratuito completo, catálogo privado, agenda ou WhatsApp de perfil gratuito.
- Cliente autenticado vê todos os negócios `claimed`, aprovados e ativos, incluindo perfis gratuitos em posição orgânica inferior. O login não ignora cidade, área, categoria, disponibilidade ou moderação.
- `unclaimed` aparece por categoria e cidade/bairro com nome, categoria, origem, data, aviso de não verificado e CTA de reivindicação; não exibe logo/galeria, catálogo, reviews, agenda, WhatsApp, preço ou peso de busca.
- Página pública Pro oferece logo, bio, categorias, catálogo quando houver, área/horários, disponibilidade, reviews verificadas, CTA de WhatsApp e compartilhamento/SEO/Open Graph. Visitante pode consultar disponibilidade, mas **precisa autenticar para confirmar reserva**.
- Perfil gratuito autenticado mantém dados, catálogo, disponibilidade e reviews, porém sem página pública indexável, sem link público e sem peso adicional.
- Suspensão, moderação, opt-out, cidade inativa ou expiração do Pro removem a projeção pública e o peso imediatamente. Dados, histórico e avaliações não são apagados.

### Ranking

O ranking aplica primeiro filtros obrigatórios de cidade, categoria/serviço, área, disponibilidade, moderação, visibilidade e opt-out. Somente candidatos elegíveis recebem score orgânico `0–100`:

- correspondência de categoria/serviço: **30**;
- distância aproximada: **25**;
- disponibilidade: **15**;
- reputação/avaliações: **15**;
- confiabilidade operacional: **10**;
- completude do perfil: **5**.

- Dados ausentes usam valor neutro; distância aproximada nunca revela coordenada exata. Avaliações usam média bayesiana com volume mínimo, não são critério único e não existem para perfil novo/`unclaimed`.
- `professional_plus` ativo aplica multiplicador explícito de **`1,25` sobre o score orgânico**, após filtros. O selo e a explicação são visíveis; não há garantia de topo, leilão de posição ou alteração na ordem de quotes.
- Gamificação atua como selo e critério de desempate, nunca como segundo percentual oculto. Empates usam disponibilidade/proximidade, volume de reviews, atualização do perfil e identificador estável.
- Avaliação não pode ser criada sem contratação real `completed`; estimular nota positiva não gera pontos adicionais.

## Alternativas consideradas

### Perfil público completo para todos os negócios

Aumentaria a descoberta, mas retiraria o principal benefício do Pro e exporia perfis importados sem confirmação. A visibilidade completa sem login fica restrita ao Pro.

### Esconder perfis gratuitos também de clientes logados

Forçaria upgrade para encontrar oferta existente e reduziria a utilidade do marketplace. O perfil gratuito permanece visível para clientes autenticados, sem destaque público.

### Peso pago como posição fixa no topo

Garantiria exposição, mas ignoraria relevância, distância e disponibilidade e criaria ranking pago. O multiplicador pós-filtro preserva a explicação e a qualidade do resultado.

### Avaliação como principal critério

Aumentaria a confiança em perfis antigos, mas prejudicaria novos profissionais e criaria incentivo a manipulação. A reputação é limitada a 15% e usa suavização bayesiana.

### Gamificação como bônus numérico adicional

Duplicaria o efeito de plano e dificultaria explicar a ordenação. Badges/desempates preservam o reconhecimento sem esconder um segundo percentual.

## Consequências

### Positivas

- O benefício Pro é claro, verificável e reversível sem apagar dados.
- Perfis importados não ganham credibilidade ou canais completos antes da reivindicação.
- A busca continua útil para clientes autenticados e não depende de anúncios.
- O ranking é explicável, com filtros antes do peso e reputação limitada.
- A expiração revoga página, link, mídia pública e peso de forma consistente.

### Negativas, riscos e custos

- Visitantes encontram menos perfis, o que exige comunicação clara sobre login e reivindicação.
- O multiplicador de 25% precisa ser auditado para não ignorar filtros ou criar expectativa de topo.
- Reviews frias e dados operacionais incompletos tornam o score inicial instável; a suavização e o valor neutro precisam ser testados.
- SEO, cache e Open Graph aumentam a superfície de vazamento e exigem invalidação na expiração.
- A distinção entre perfil gratuito e Pro deve permanecer consistente em site, web, mobile e admin.

### Impacto na implementação e na operação

`TASK-013` evolui planos/entitlements por negócio; `TASK-024` implementa página, visibilidade e ranking; `TASK-021` fornece mídia pública/revogação; `TASK-023` fornece booking logado; `TASK-014` exige evidências de `AC-MVP-035`/`036`. Este ADR não implementa nenhuma página ou score.

## Referências

- [PRD](../../PRD.md)
- [ARCHITECTURE](../../ARCHITECTURE.md)
- [DATABASE_SCHEMA](../../DATABASE_SCHEMA.md)
- [DESIGN_SYSTEM](../DESIGN_SYSTEM.md)
- [ROADMAP](../ROADMAP.md)
- [TASK-013](../tasks/TASK-013-subscriptions-entitlements.md)
- [TASK-024](../tasks/TASK-024-professional-public-profile-and-visibility.md)
- [TASK-025](../tasks/TASK-025-media-profile-booking-geography-planning.md)
