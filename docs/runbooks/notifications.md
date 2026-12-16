# Runbook: avisos, fila e retenção

Cobre o que existe no código hoje. Não há ambiente publicado, métricas coletadas nem alerta externo: onde isso importa, está indicado.

## Como o envio funciona

- O PostgreSQL é a fonte de verdade: `outbox_events` (fatos), `notifications` (avisos) e `notification_deliveries` (uma por canal e destino), todos com lease.
- Fora do ambiente local, a API só pede uma varredura na fila BullMQ; o `worker` distribui uma entrega por job e repete a varredura a cada 5 segundos.
- Perder o Redis não perde avisos: a varredura reencontra o que está pendente no banco.

## Sintomas e ações

| Sintoma | Onde olhar | Ação |
|---|---|---|
| Nada é enviado | Log do worker (`Worker pronto … fila bullmq`) e `redis unavailable` | Conferir `REDIS_URL` e se o processo `worker` está no ar; ao voltar, o atraso é processado sozinho |
| Muitas falhas de um canal | Log `delivery <id> failed: <código>`; `GET /api/v1/admin/notification-deliveries/failed` | `rejected` indica credencial, remetente ou modelo recusado pelo fornecedor: corrigir antes de reenviar |
| Entrega presa em `sending` | `notification_deliveries.updated_at` | Nenhuma: o lease vence e outra passada a retoma |
| Evento preso em `outbox_events` com `failed` | `last_error_code` | Corrigir a causa e voltar `status` para `pending`; a deduplicação impede aviso repetido |

## Reenvio manual

`POST /api/v1/admin/notification-deliveries/failed/{deliveryId}/replay`, com papel `support_agent` ou `admin`. O reenvio é auditado e passa pelas mesmas revalidações: aviso cancelado, obsoleto ou com canal desligado não sai.

Antes de reenviar, a causa precisa estar corrigida; as tentativas recomeçam (5 para críticos, 3 para os demais).

## Retenção

`RetentionService` roda junto das tarefas de tempo, no máximo uma vez por hora por processo:

| Dado | Prazo |
|---|---|
| Desafio de código de reivindicação | 30 dias após decisão ou expiração |
| CNPJ, nota e comprovante de reivindicação | 180 dias após a decisão |
| Avisos e entregas encerrados | 90 dias |
| Token de aparelho revogado | 30 dias |
| Evento de outbox publicado | 30 dias |

Os prazos são os de `DATABASE_SCHEMA.md` §9.2 e dependem de revisão legal antes do piloto. Não há hoje retenção por investigação (`legal hold`): se precisar preservar algo, desligar a purga antes do prazo.

## O que falta para operar

- Métricas e alertas (fila parada, taxa de falha, idade da entrega mais antiga): dependem da escolha de observabilidade.
- Webhooks de entrega da Brevo e da Meta: hoje `sent` significa apenas aceito pelo fornecedor, nunca lido.
- Ensaio em staging com os fornecedores reais.
