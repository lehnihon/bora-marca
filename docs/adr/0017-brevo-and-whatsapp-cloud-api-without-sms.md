# ADR 0017: E-mail pela Brevo, código pela Cloud API da Meta, sem SMS

- **Status:** Accepted
- **Data:** 2026-12-16

## Contexto

O `DEP-COMMS-001` deixava em aberto os fornecedores de e-mail, SMS e WhatsApp. A reivindicação de perfil precisa entregar um código por um canal do próprio negócio, e os avisos e a confirmação de conta precisam de e-mail real fora do ambiente local.

## Decisão

- E-mail transacional (conta, avisos e código de reivindicação) usa a API da Brevo.
- O código por telefone usa somente a Cloud API oficial do WhatsApp (Meta), com modelo de categoria `authentication`.
- **Não há SMS.** O canal sai do contrato, da interface e do enum do banco.
- Os adapters ficam atrás das portas existentes (`MailerPort`, `VerificationSender`). Sem credenciais, o ambiente local grava as mensagens em arquivo; fora dele a API não sobe sem a Brevo, e o canal WhatsApp simplesmente não é oferecido sem a conta da Meta.

## Alternativas consideradas

### SMS como reserva do WhatsApp

Acrescentaria um segundo fornecedor e custo por mensagem. Quem não recebe pelo WhatsApp nem tem e-mail de domínio próprio segue pela revisão manual com CNPJ.

### BSP intermediário para o WhatsApp

Simplificaria o cadastro, mas adiciona intermediário e custo. A API oficial atende ao envio de um único modelo.

## Consequências

- Perfis só com telefone que não usa WhatsApp dependem da revisão manual.
- Antes de produção faltam: conta e domínio verificado na Brevo; conta comercial, número e modelo aprovado na Meta; webhooks de entrega (hoje `sent` significa apenas aceito pelo fornecedor).
- Push continua sem fornecedor.
