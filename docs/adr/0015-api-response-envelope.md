# ADR 0015: Envelope de respostas da API

- **Status:** Accepted
- **Data:** 2026-12-15

## Contexto

Até a `TASK-031`, só os erros de `/api/v1` tinham envelope (`{ error: { code, message, requestId, fieldErrors? } }`). O sucesso devolvia o DTO sem envelope, e listas devolviam `{ items, nextCursor }`. Web, admin e mobile (`TASK-004`) teriam de tratar formatos diferentes por rota, e a paginação não informava `limit` nem `hasMore` de forma uniforme.

## Decisão

Toda resposta de `/api/v1` usa um de três formatos:

```jsonc
// Recurso único (200/201)
{ "data": { "userId": "...", "displayName": "Bruna" }, "meta": { "requestId": "..." } }

// Lista paginada por cursor
{
  "data": [{ "id": "..." }],
  "meta": { "requestId": "...", "page": { "limit": 20, "nextCursor": "eyJ...", "hasMore": true } }
}

// Erro (formato já existente, sem mudança)
{ "error": { "code": "validation_failed", "message": "Dados inválidos.", "requestId": "...", "fieldErrors": [] } }
```

- `data` e `error` são mutuamente exclusivos; o status HTTP continua sendo o primeiro sinal.
- `meta.requestId` é o mesmo valor do header `x-request-id`.
- **Sem `message` de sucesso.** Texto de interface é do cliente (PT-BR, acessibilidade, i18n); a API entrega dados e códigos. No erro, `message` é só fallback seguro: clientes decidem por `code` ([ADR 0014](0014-api-layering-and-domain-errors.md)).
- **Paginação somente por cursor**, com `limit`, `nextCursor` e `hasMore`. Não há `total` nem número de página: `count(*)` é caro e inconsistente com dados que mudam durante a navegação. Uma rota administrativa que precise de total pode acrescentar `meta.page.total` opcional, documentado no contrato dela.
- Controllers e services devolvem o DTO puro ou `PageResult` (`apps/api/src/common/page.ts`, com `toPage()` para queries `LIMIT limit + 1`). O `ResponseEnvelopeInterceptor` global monta o envelope; ninguém monta `{ data }` à mão.
- Contratos em `packages/contracts/src/envelope.ts` (`dataEnvelopeSchema`, `pageEnvelopeSchema`); o Swagger usa `ApiJsonResponse` (envelopa automaticamente) e `ApiPageResponse`.
- `/api/auth/*` mantém o contrato do Better Auth, que não passa pelo Nest.

## Alternativas consideradas

### `{ data, message, meta }` com mensagem de sucesso

Acopla texto de interface à API, duplica responsabilidade de copy e dificulta i18n. Rejeitada.

### DTO sem envelope (só status HTTP)

Padrão REST comum, mas deixa paginação e `requestId` em formatos diferentes por rota. Rejeitada.

### Erro dentro de `meta`/`errors[]` ao lado de `data`

Permitiria respostas parciais ambíguas; o envelope de erro já está estável no contrato e nos testes. Rejeitada.

### Paginação por offset/página com `total`

Pula ou repete itens quando a coleção muda e custa `count(*)`. Rejeitada como padrão.

## Consequências

### Positivas

- Um único caminho de parse no cliente HTTP de cada superfície: `data`, `meta.page` ou `error`.
- Correlação de suporte por `meta.requestId` também no sucesso.
- Paginação uniforme e reutilizável (`toPage`).

### Negativas, riscos e custos

- Mudança incompatível do formato de sucesso; aceitável porque nenhum cliente consumia a API.
- Corpo um pouco maior.

### Impacto na implementação e na operação

- `TASK-032` aplica o envelope; `TASK-004` implementa o desembrulho no cliente HTTP de cada superfície (ARCHITECTURE §9.3).
- `cursorPageSchema`/`CursorPage` saem do contracts, substituídos por `pageEnvelopeSchema`/`PageEnvelope`.

## Referências

- [Architecture](../../ARCHITECTURE.md), seções 9.3 e 11.3
- [ADR 0014](0014-api-layering-and-domain-errors.md)
- [TASK-032](../tasks/TASK-032-api-response-envelope.md)
- [TASK-004](../tasks/TASK-004-client-foundations.md)
