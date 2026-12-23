import type { ApiErrorCode, FieldError } from '@bora-marca/contracts';

/** Mensagem padrão PT-BR por código; clientes decidem pelo código, nunca pela mensagem. */
export const DEFAULT_MESSAGE_BY_CODE: Readonly<Record<ApiErrorCode, string>> = {
  bad_request: 'Requisição inválida.',
  unauthenticated: 'Sessão ausente ou expirada.',
  forbidden: 'Acesso negado.',
  account_type_not_allowed: 'Esta ação não está disponível para este tipo de conta.',
  origin_not_allowed: 'Origem não permitida.',
  not_found: 'Recurso não encontrado.',
  conflict: 'Conflito com o estado atual do recurso.',
  idempotency_key_reused: 'Idempotency-Key já usada com outro conteúdo.',
  insufficient_credits: 'Você está sem créditos.',
  booking_limit_reached: 'Você atingiu o limite de horários marcados.',
  booking_restricted: 'Novas reservas estão pausadas para a sua conta.',
  validation_failed: 'Dados inválidos.',
  rate_limited: 'Muitas tentativas. Tente novamente em instantes.',
  internal_error: 'Erro interno. Tente novamente.',
  service_unavailable: 'Serviço temporariamente indisponível.',
};

/**
 * Erro de regra de negócio (ADR 0014). Não depende de HTTP nem do NestJS: services o lançam tanto na API quanto no
 * worker, e só o `AllExceptionsFilter` traduz `code` em status HTTP. Repositories não lançam `DomainError`.
 */
export class DomainError extends Error {
  override readonly name = 'DomainError';

  constructor(
    readonly code: ApiErrorCode,
    message: string = DEFAULT_MESSAGE_BY_CODE[code],
    readonly fieldErrors?: readonly FieldError[],
  ) {
    super(message);
  }
}

export const unauthenticated = () => new DomainError('unauthenticated');
export const forbidden = (message?: string) => new DomainError('forbidden', message);
/** Usado também para recursos alheios quando a política não deve revelar existência. */
export const accountTypeNotAllowed = (required: 'customer' | 'professional') =>
  new DomainError(
    'account_type_not_allowed',
    required === 'customer'
      ? 'Para contratar, use uma conta de cliente.'
      : 'Para atender, use uma conta de profissional.',
  );
export const notFound = (message?: string) => new DomainError('not_found', message);
export const conflict = (message: string) => new DomainError('conflict', message);
export const idempotencyKeyReused = () => new DomainError('idempotency_key_reused');
export const serviceUnavailable = (message?: string) =>
  new DomainError('service_unavailable', message);
export const validationFailed = (fieldErrors: readonly FieldError[]) =>
  new DomainError('validation_failed', undefined, fieldErrors);
/** Atalho para `422` de um único campo; `path` vazio (`""`) é erro global do formulário. */
export const fieldInvalid = (path: string, code: string, message: string) =>
  validationFailed([{ path, code, message }]);
