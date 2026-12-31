# ADR 0029 — Níveis de plano profissional e créditos mensais do cliente

- **Status:** Accepted
- **Data:** 2026-12-31

## Contexto

Não havia limite de negócios por conta e o cliente sem plano só recebia o crédito inicial e um por nível. O usuário pediu limite de negócios por plano e entrada mensal de créditos para o cliente.

## Decisão

- Planos profissionais: `free` (1 negócio), `professional_plus` (1 negócio, com as vantagens nele) e `professional_multi`, “Profissional Plus 3” (até 3 negócios do dono, todos com as vantagens). O limite é o recurso de plano `business_limit`, conferido no cadastro e na reivindicação sob o mesmo lock.
- Preços iniciais do seed de desenvolvimento: Cliente Pro R$ 14,90, Profissional Plus R$ 39,90 e Profissional Plus 3 R$ 89,90 por mês, editáveis no admin.
- Créditos do cliente, por mês-calendário UTC: +1 para todos, +1 a partir do Ouro (nível 3) e +3 no Cliente Pro. Saldo máximo 5.
- O crédito inicial e o +1 único por nível continuam. Profissional segue sem entrada mensal no `free` e recebe +3 com plano pago.
- Quem já tem mais negócios do que o plano permite mantém todos e não cria outro.

## Consequências

- Passar de Profissional Plus para Plus 3 no mesmo negócio exige que a assinatura atual termine; a troca direta fica para depois.
- Substitui no [ADR 0013](0013-unified-credits-and-professional-promotions.md) a regra de não haver entrada mensal para quem não paga.
