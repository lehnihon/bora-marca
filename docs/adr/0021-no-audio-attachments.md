# ADR 0021 — Sem anexos de áudio

- Status: Accepted
- Data: 2026-12-21

## Contexto

O [ADR 0008](0008-media-storage-and-upload.md) previa um áudio de até 2 minutos por solicitação de orçamento. Ele exigiria validação de duração no servidor, gravação no app e no navegador e retenção de um conteúdo sensível, e nada disso foi implementado.

## Decisão

A plataforma não recebe nem armazena áudio. A solicitação tem descrição textual obrigatória e até 3 fotos. Áudios e conversas desse tipo acontecem livremente pelo WhatsApp, fora da Bora Marca, pelo atalho que já existe depois do aceite, sem a plataforma registrar ou interpretar o envio.

## Consequências

- Substitui somente o que o ADR 0008 diz sobre áudio; o restante continua valendo.
- O valor `audio` do enum `media_kind` e o ramo correspondente da constraint ficam sem uso, sem migration.
- Antes do aceite continua sem contato entre as partes: o WhatsApp não vira canal para o pedido aberto.
