import { apiErrorSchema, type ApiErrorCode, type FieldError } from '@bora-marca/contracts';

/**
 * Erro tipado de toda chamada à API. Telas decidem por `code`, nunca pela mensagem
 * (ARCHITECTURE §9.3). Resposta fora do envelope vira `internal_error`.
 */
export class ApiRequestError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly requestId: string | undefined;
  readonly fieldErrors: readonly FieldError[];

  constructor(init: {
    code: ApiErrorCode;
    status: number;
    message: string;
    requestId?: string | undefined;
    fieldErrors?: readonly FieldError[] | undefined;
  }) {
    super(init.message);
    this.name = 'ApiRequestError';
    this.code = init.code;
    this.status = init.status;
    this.requestId = init.requestId;
    this.fieldErrors = init.fieldErrors ?? [];
  }
}

/** Converte um corpo de erro qualquer em `ApiRequestError`, validando o envelope. */
export function toApiRequestError(status: number, body: unknown): ApiRequestError {
  const parsed = apiErrorSchema.safeParse(body);
  if (!parsed.success) {
    return new ApiRequestError({
      code: status === 503 ? 'service_unavailable' : 'internal_error',
      status,
      message: 'Resposta inesperada do servidor.',
    });
  }
  const { code, message, requestId, fieldErrors } = parsed.data.error;
  return new ApiRequestError({ code, status, message, requestId, fieldErrors });
}

export function networkError(): ApiRequestError {
  return new ApiRequestError({
    code: 'service_unavailable',
    status: 0,
    message: 'Sem conexão com o servidor.',
  });
}

/** Mensagens de interface por código (BRAND.md §10): específicas, com próximo passo. */
const MESSAGES: Record<ApiErrorCode, string> = {
  bad_request: 'Não foi possível processar o pedido. Revise os dados e tente novamente.',
  unauthenticated: 'Sua sessão terminou. Entre novamente para continuar.',
  forbidden: 'Você não tem permissão para fazer isso.',
  account_type_not_allowed: 'Esta ação não está disponível para este tipo de conta.',
  origin_not_allowed: 'Pedido recusado por segurança. Feche o app, abra de novo e tente outra vez.',
  not_found: 'Não encontramos o que você procurava.',
  conflict: 'Esses dados mudaram enquanto você editava. Volte à tela e tente novamente.',
  booking_limit_reached:
    'Você já tem um horário com este profissional ou três marcados no total. Cancele um na Agenda para marcar outro.',
  booking_restricted:
    'Novas marcações estão pausadas por cancelamentos ou faltas recentes. Tente de novo em alguns dias.',
  insufficient_credits: 'Você está sem créditos. Cada pedido de orçamento usa 1.',
  idempotency_key_reused: 'Este envio já foi processado com outros dados. Volte à tela e confira.',
  validation_failed: 'Revise os campos indicados.',
  rate_limited: 'Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.',
  internal_error:
    'Algo falhou do nosso lado. Os dados preenchidos continuam aqui; tente novamente.',
  service_unavailable:
    'Sem conexão com o servidor. Os dados preenchidos continuam nesta tela. Tente novamente.',
};

export function describeApiError(error: unknown): string {
  if (!(error instanceof ApiRequestError)) return MESSAGES.internal_error;
  // Só o servidor sabe a data em que a pausa acaba.
  if (error.code === 'booking_restricted') return error.message;
  return MESSAGES[error.code];
}
