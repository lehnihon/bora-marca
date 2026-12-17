# ADR 0019: Registro mínimo de eventos de produto

- **Status:** Accepted
- **Data:** 2026-12-17

## Contexto

O PRD pede registrar no máximo o clique do atalho do WhatsApp (`whatsapp_shortcut_opened`, `FR-NOTIFICATION` e `FR-BOOKING-017`) sem tratá-lo como mensagem enviada, entregue ou lida. Não havia onde guardar isso, e o ADR anterior adiou um pipeline de analytics por exigir decisão arquitetural.

## Decisão

- Tabela `app_events` com só `event`, `user_id`, `subject_type`, `subject_id` e `occurred_at`. Sem texto de mensagem, telefone ou qualquer outro dado pessoal.
- Lista fechada de eventos validada no contrato e no banco (hoje, apenas `whatsapp_shortcut_opened`) e de tipos de assunto (`appointment`, `service_request`, `order`).
- `POST /api/v1/events` aceita só o cliente da contratação e grava no máximo um registro por pessoa, evento e assunto; repetir não infla a contagem.
- O registro nunca altera agendamento, pedido ou orçamento, e não cria reserva, review nem pontos.
- Não há pipeline de analytics, agregação nem exportação. Um evento novo exige alterar a lista fechada e este ADR.

## Consequências

- Dá para medir quantas pessoas abriram o atalho, sem rastrear conteúdo ou comportamento fora da sessão.
- Qualquer métrica além disso (funil, tempo de uso) continua fora do MVP e pede novo ADR.
