import { describe, expect, it } from 'vitest';

import { ApiRequestError } from '../lib/api/errors';
import { mapAuthError } from '../lib/auth/errors';
import { mapFieldErrors, mapSubmitError } from '../lib/forms/server-errors';

const options = {
  fields: ['displayName', 'phone', 'items.0.qty'],
  pathMap: { phoneE164: 'phone' },
};

describe('mapper 422 → Bit Form', () => {
  it('leva paths conhecidos aos campos (com pathMap e índices) e o resto ao resumo', () => {
    const mapped = mapFieldErrors(
      [
        { path: 'displayName', code: 'too_big', message: 'Nome longo' },
        { path: 'phoneE164', code: 'invalid', message: 'Telefone inválido' },
        { path: 'items[0].qty', code: 'too_small', message: 'Quantidade mínima 1' },
        { path: '', code: 'custom', message: 'Informe ao menos um campo' },
        { path: 'unknownField', code: 'invalid', message: 'Campo desconhecido' },
      ],
      options,
    );
    expect(mapped.fieldErrors).toEqual({
      displayName: ['Nome longo'],
      phone: ['Telefone inválido'],
      'items.0.qty': ['Quantidade mínima 1'],
    });
    expect(mapped.summary).toEqual(['Informe ao menos um campo', 'Campo desconhecido']);
  });

  it('erros não-422 viram resumo com mensagem por code', () => {
    const conflict = new ApiRequestError({ code: 'conflict', status: 409, message: 'x' });
    expect(mapSubmitError(conflict, options)).toEqual({
      fieldErrors: {},
      summary: [expect.stringMatching(/Recarregue/)],
    });
    expect(mapSubmitError(new Error('boom'), options).summary[0]).toMatch(/Algo falhou/);
  });

  it('422 sem fieldErrors ainda mostra um resumo', () => {
    const error = new ApiRequestError({ code: 'validation_failed', status: 422, message: 'x' });
    expect(mapSubmitError(error, options).summary).toEqual(['Revise os campos indicados.']);
  });
});

describe('erros do Better Auth → formulário', () => {
  it('mapeia por code, nunca pela mensagem em inglês', () => {
    expect(
      mapAuthError({ status: 401, code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid' }),
    ).toEqual({
      fieldErrors: {},
      summary: ['E-mail ou senha incorretos.'],
    });
    expect(
      mapAuthError({ status: 422, code: 'USER_ALREADY_EXISTS' }).fieldErrors['email'],
    ).toHaveLength(1);
    expect(
      mapAuthError({ status: 400, code: 'PASSWORD_TOO_SHORT' }).fieldErrors['password'],
    ).toHaveLength(1);
    expect(mapAuthError({ status: 403, code: 'EMAIL_NOT_VERIFIED' }).summary[0]).toMatch(
      /Confirme/,
    );
  });

  it('429 e falhas de servidor viram resumo acionável', () => {
    expect(mapAuthError({ status: 429 }).summary[0]).toMatch(/Aguarde/);
    expect(mapAuthError({ status: 500 }).summary[0]).toMatch(/Tente novamente/);
  });
});

describe('mensagens por operação no admin', () => {
  it('um 409 recebe a mensagem específica da operação', () => {
    const conflict = new ApiRequestError({ code: 'conflict', status: 409, message: 'x' });
    expect(
      mapSubmitError(conflict, { fields: ['reason'], messages: { conflict: 'Já revogado.' } }),
    ).toEqual({ fieldErrors: {}, summary: ['Já revogado.'] });
  });
});
