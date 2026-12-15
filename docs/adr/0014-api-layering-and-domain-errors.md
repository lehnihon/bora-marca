# ADR 0014: Camadas da API e erros de domínio

- **Status:** Accepted
- **Data:** 2026-12-15

## Contexto

A fundação de `apps/api` (`TASK-003`) deixou regra de negócio espalhada entre repository e controller. O caso que motivou esta decisão:

```ts
// user-profiles.repository.ts — ANTES
async update(...): Promise<ProfileRow | 'invalid_quiet_hours' | undefined> {
  ...
  if (start === end) return 'invalid_quiet_hours';
}

// users.controller.ts — ANTES
const result = await this.profiles.update(actor.userId, body);
if (result === 'invalid_quiet_hours') throw validationFailed([...]);
if (!result) throw notFound();
```

O repository decidia uma regra e devolvia uma string-sentinela; o controller precisava conhecer cada sentinela e montar o erro HTTP. O mesmo acontecia com `{ status: 'key_reused' }` no registro de consentimento. Além disso, os erros (`AppHttpError`) herdavam de `HttpException` do NestJS e não serviam ao `worker.ts`, que não tem HTTP. Os próximos domínios (mídia, catálogo, pedidos, créditos, promoções) têm muito mais regras e copiariam o padrão.

## Decisão

### Camadas

| Camada | Arquivo | Responsabilidade | Proibido |
|---|---|---|---|
| Controller | `*.controller.ts` | Validar entrada (`ZodPipe`, `@IdempotencyKey()`), obter `@CurrentActor()`/`@RequestId()`, chamar **um** método do service, ajustar detalhes HTTP (status 200/201) | Acessar banco/repository, interpretar resultado para decidir erro, regra de negócio |
| Service | `*.service.ts` | Casos de uso: autorização por recurso, regras, transações (`db.transaction` passando `tx` aos repositories), auditoria, `throw` de erro de domínio | Montar SQL/Drizzle, importar `database/schema`, lançar `HttpException` |
| Regra pura | `*.rules.ts` | Funções sem I/O (`assertValidQuietHours`), testáveis sem banco | Acesso a banco |
| Repository | `*.repository.ts` | Persistência: queries, locks, upserts; devolve linha, lista, `undefined` ou `boolean` de fato | Retornar string/union de status como canal de erro, lançar erro de domínio, aplicar regra de negócio |

Repository só lança `Error` comum para violação de invariante interna impossível (por exemplo, linha ausente logo após um upsert), que vira `500`.

### Erros de domínio

- `DomainError` (`apps/api/src/common/errors.ts`) carrega `code: ApiErrorCode`, mensagem PT-BR e `fieldErrors` opcionais, sem importar `@nestjs/*`. Serve à API e ao worker.
- Factories genéricas (`notFound`, `forbidden`, `conflict`, `validationFailed`, `fieldInvalid`, `idempotencyKeyReused`, `serviceUnavailable`) ficam em `common/errors.ts`.
- Erros específicos de cada módulo ficam em `<module>/<module>.errors.ts` como factories nomeadas (`invalidQuietHours()`, `lastActiveAdmin()`), concentrando as mensagens.
- Somente o `AllExceptionsFilter` conhece HTTP: `STATUS_BY_CODE` é um `Record<ApiErrorCode, HttpStatus>` exaustivo, então um código novo no contrato não compila sem status.
- Código novo de erro exige alteração em `packages/contracts` (`apiErrorCodeSchema`), `DEFAULT_MESSAGE_BY_CODE` e `STATUS_BY_CODE`.

O caso de origem ficou assim:

```ts
// user-profiles.repository.ts — DEPOIS: só persistência
async update(userId, patch): Promise<ProfileRow | undefined>

// users.service.ts — DEPOIS: regra e erro
assertValidQuietHours(start, end); // lança invalidQuietHours()
const row = await this.profiles.update(actor.userId, patch);
if (!row) throw notFound();

// users.controller.ts — DEPOIS: só delega
return this.users.updateProfile(actor, body);
```

### Reuso

Helpers comuns substituem código que se repetiria em cada domínio: `@IdempotencyKey()` + `@ApiIdempotencyKey()`, `@RequestId()`, cursor genérico `(instante, uuid)` em `common/cursor.ts`, `definedFields()` para PATCH parcial e `DatabaseHealth` para readiness.

### Guarda automática

`apps/api/eslint.config.js` aplica `no-restricted-imports`: repository não importa `common/errors`, `*.errors` ou `*.rules`; service e controller não importam `drizzle-orm`/`database/schema`; controller não importa `database/client` nem repositories; `HttpException` só no filter. Retornos-sentinela em string não são detectáveis por lint e ficam cobertos por este ADR, AGENTS e review.

## Alternativas consideradas

### Repository lança o erro

Elimina a sentinela com menos arquivos, mas mistura regra com persistência, impede reutilizar o repository em outro caso de uso com regra diferente e exige banco para testar a regra. Rejeitada.

### Manter `AppHttpError` (subclasse de `HttpException`)

Funciona na API, mas acopla services ao NestJS/HTTP e não serve ao worker. Rejeitada.

### Result types (`Result<T, E>`) em vez de exceções

Explícito no tipo, mas obriga todo controller a desembrulhar e mapear o erro, que é exatamente o problema original. Rejeitada para erros de regra; repositories continuam livres para devolver `undefined`/`boolean` quando é fato, não erro.

## Consequências

### Positivas

- Controllers finos e uniformes; regras e mensagens concentradas e testáveis sem banco.
- Mesmos services e erros utilizáveis por API e worker.
- Lint e tipo exaustivo impedem as regressões mais comuns.

### Negativas, riscos e custos

- Mais arquivos por módulo (`service`, `errors`, `rules`).
- O `/api/v1/ready` passa a responder `503` com `service_unavailable` em vez de `internal_error` (nenhum cliente existia).

### Impacto na implementação e na operação

- `TASK-031` aplica a decisão a `users`, `admin`, `health`, `auth` e `audit` (`AuditService` virou `AuditLogRepository`).
- Todo módulo novo segue a tabela de camadas; reviews recusam sentinelas de status vindas de repository.
- Clientes (`TASK-004`) decidem por `error.code` do envelope, nunca pela mensagem.

## Referências

- [Architecture](../../ARCHITECTURE.md), seções 4.1 e 11.3
- [TASK-031](../tasks/TASK-031-api-layering-and-domain-errors.md)
- [TASK-003](../tasks/TASK-003-database-api-auth-foundation.md)
- [TASK-004](../tasks/TASK-004-client-foundations.md)
