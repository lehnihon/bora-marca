# ADR 0025: Push no celular pela Expo

- **Status:** Accepted
- **Data:** 2026-12-23

## Contexto

Profissionais e clientes precisam saber de pedidos, respostas e horários sem abrir o app. O push estava atrás de um port sem fornecedor (`DEP-COMMS-001`): o servidor só gravava o aviso em arquivo.

## Decisão

- Envio pelo serviço Expo Push, um só para Android e iOS, atrás de `PushSender`.
- `PUSH_DRIVER=expo|file`; `file` é o padrão local. `EXPO_ACCESS_TOKEN` é opcional.
- `DeviceNotRegistered` revoga o aparelho; `429`, `5xx` e excesso de ritmo são repetidos pela fila existente.
- Sem push no navegador por agora; a web tem a área de alertas.
- A área de alertas continua sendo o canal de leitura (ADR 0020): o push é um extra.

## Alternativas consideradas

FCM e APNs diretos exigiriam duas integrações e gestão de certificados sem ganho no volume do piloto. OneSignal acrescentaria outro serviço com cópia dos dados.

## Consequências

- Título e texto do aviso passam pela Expo, Google e Apple; os modelos não levam dado sensível.
- Exige conta Expo/EAS, projeto Firebase e, para iOS, conta Apple (`TASK-034`).
- A Expo não aceita chave de idempotência: uma resposta perdida pode repetir um push.
- "Aceito pela Expo" não é entrega; os recibos não são consultados.

## Referências

- [ADR 0020](0020-notifications-push-and-in-app-only.md)
- [TASK-042](../tasks/TASK-042-expo-push.md)
