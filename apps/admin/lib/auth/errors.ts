import type { FormErrorMapping } from '../forms/server-errors';

/** Erro devolvido pelo Better Auth client (`{ data, error }`). */
export interface AuthClientError {
  readonly status: number;
  readonly code?: string | undefined;
  readonly message?: string | undefined;
}

/**
 * Erros de `/api/auth/*` → formulário. O Better Auth não usa o envelope de `/api/v1`, então
 * o mapeamento é por `code`/status, nunca pela mensagem em inglês.
 */
export function mapAuthError(error: AuthClientError): FormErrorMapping {
  const field = (name: string, message: string): FormErrorMapping => ({
    fieldErrors: { [name]: [message] },
    summary: [],
  });
  const summary = (message: string): FormErrorMapping => ({ fieldErrors: {}, summary: [message] });

  if (error.status === 429) {
    return summary('Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.');
  }
  switch (error.code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
      return summary('E-mail ou senha incorretos.');
    case 'EMAIL_NOT_VERIFIED':
      return summary(
        'Confirme seu e-mail antes de entrar. Enviamos um novo link de confirmação para a sua caixa de entrada.',
      );
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return field('email', 'Já existe uma conta com este e-mail. Entre ou recupere a senha.');
    case 'INVALID_EMAIL':
      return field('email', 'Informe um e-mail válido, como nome@exemplo.com.');
    case 'PASSWORD_TOO_SHORT':
      return field('password', 'A senha precisa ter pelo menos 10 caracteres.');
    case 'PASSWORD_TOO_LONG':
      return field('password', 'A senha pode ter no máximo 128 caracteres.');
    case 'INVALID_NAME':
      return field('name', 'Informe um nome entre 1 e 80 caracteres.');
    default:
      return summary(
        error.status >= 500 || error.status === 0
          ? 'Sem conexão com o servidor. Os dados preenchidos continuam nesta tela. Tente novamente.'
          : 'Não foi possível concluir. Revise os dados e tente novamente.',
      );
  }
}
