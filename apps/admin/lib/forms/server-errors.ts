import type { ApiErrorCode, FieldError } from '@bora-marca/contracts';

import { ApiRequestError, describeApiError } from '../api/errors';

/**
 * Mapper único `422 → Bit Form` do web app (ARCHITECTURE §9.2). Converte os `fieldErrors`
 * da API em erros de campo (paths conhecidos) e itens de resumo (globais, desconhecidos e
 * demais status), sem descartar nenhum erro.
 */
export interface FormErrorMapping {
  /** Erros por nome de campo do formulário, prontos para `setServerErrors`. */
  readonly fieldErrors: Record<string, string[]>;
  /** Mensagens do resumo: erros globais, paths desconhecidos e erros não-422. */
  readonly summary: string[];
}

export interface MapOptions {
  /** Campos existentes no formulário. */
  readonly fields: readonly string[];
  /** Path do DTO → campo do formulário, quando diferem (ex.: `phoneE164` → `phone`). */
  readonly pathMap?: Readonly<Record<string, string>>;
  /** Mensagem específica da operação por `error.code` (ex.: o que um `409` significa aqui). */
  readonly messages?: Partial<Record<ApiErrorCode, string>>;
}

function normalizePath(path: string): string {
  // `items[0].qty` e `items.0.qty` viram o mesmo path pontuado do Bit Form.
  return path.replace(/\[(\d+)\]/g, '.$1').replace(/^\./, '');
}

export function mapFieldErrors(
  errors: readonly FieldError[],
  options: MapOptions,
): FormErrorMapping {
  const known = new Set(options.fields);
  const fieldErrors: Record<string, string[]> = {};
  const summary: string[] = [];
  for (const error of errors) {
    const normalized = normalizePath(error.path);
    const field = options.pathMap?.[normalized] ?? normalized;
    if (field && known.has(field)) {
      const list = fieldErrors[field] ?? [];
      if (!list.includes(error.message)) list.push(error.message);
      fieldErrors[field] = list;
    } else if (!summary.includes(error.message)) {
      summary.push(error.message);
    }
  }
  return { fieldErrors, summary };
}

/** Qualquer erro de submit → mapeamento. Só `validation_failed` chega aos campos. */
export function mapSubmitError(error: unknown, options: MapOptions): FormErrorMapping {
  if (error instanceof ApiRequestError && error.code === 'validation_failed') {
    const mapped = mapFieldErrors(error.fieldErrors, options);
    if (mapped.summary.length === 0 && Object.keys(mapped.fieldErrors).length === 0) {
      return { fieldErrors: {}, summary: [describeApiError(error)] };
    }
    return mapped;
  }
  const specific = error instanceof ApiRequestError ? options.messages?.[error.code] : undefined;
  return { fieldErrors: {}, summary: [specific ?? describeApiError(error)] };
}
