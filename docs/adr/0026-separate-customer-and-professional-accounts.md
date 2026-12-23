# ADR 0026 — Contas separadas de cliente e de profissional

- **Status:** Accepted
- **Data:** 2026-12-23

## Contexto

Uma conta era cliente e, por `business_members`, também profissional, alternando de modo. Os avisos dos dois papéis chegavam juntos e a alternância confundiu no uso.

## Decisão

- `user_profiles.account_type` (`customer` ou `professional`), escolhido no cadastro e sem troca.
- O servidor recusa com `account_type_not_allowed` as ações que não cabem ao tipo; o vínculo com o negócio continua sendo conferido por recurso.
- Quem quer contratar e atender usa duas contas.
- Contas com vínculo ativo em negócio foram migradas para `professional`.

## Consequências

Cada app abre direto no que a pessoa usa. O profissional precisa de outro e-mail para contratar, e o histórico de cliente de quem virou `professional` na migração deixa de aparecer para essa conta.
