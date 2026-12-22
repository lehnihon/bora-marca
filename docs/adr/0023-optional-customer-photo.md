# ADR 0023 — Foto de perfil opcional do usuário

- Status: `Accepted`
- Data: 2026-12-22

## Contexto

A decisão anterior proibia avatar de usuário: clientes apareciam só com iniciais. Ao revisar o app mobile-first, o usuário decidiu que cliente e profissional podem ter foto.

## Decisão

- O usuário pode enviar uma foto de perfil, opcional, pelo mesmo fluxo de mídia (ADR 0008/0022): upload assinado, validação no servidor, remoção de EXIF/GPS e variantes privadas.
- A foto nunca é pública nem vai para CDN. Quem vê: o próprio usuário e, depois de reserva confirmada ou proposta aceita, quem atende naquele negócio.
- Antes da escolha (pedido aberto, convites) continuam só as iniciais.
- Sem foto em avaliação, sem avatar de membro da equipe; o negócio continua com uma única logo/foto.

## Consequências

- Muda `FR-MEDIA-007`, `BR-MEDIA-002`, os guardrails do `AGENTS.md` e a identidade em `docs/BRAND.md`.
- A foto é dado pessoal: trocar ou remover apaga os arquivos anteriores, e a exclusão da conta também.
