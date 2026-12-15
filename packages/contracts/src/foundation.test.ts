import { describe, expect, it } from 'vitest';

import {
  apiErrorSchema,
  cursorPageQuerySchema,
  grantAdminRoleRequestSchema,
  ianaTimezoneSchema,
  idempotencyKeySchema,
  localTimeSchema,
  phoneE164Schema,
  recordConsentRequestSchema,
  toFieldErrors,
  updateUserProfileRequestSchema,
} from './index.js';

describe('primitivos', () => {
  it('telefone só em E.164', () => {
    expect(phoneE164Schema.safeParse('+5519999990000').success).toBe(true);
    for (const bad of ['19999990000', '(19) 99999-0000', '+0123', '+55 19 99999 0000']) {
      expect(phoneE164Schema.safeParse(bad).success).toBe(false);
    }
  });

  it('timezone IANA, sem offset fixo', () => {
    expect(ianaTimezoneSchema.safeParse('America/Sao_Paulo').success).toBe(true);
    for (const bad of ['+03:00', 'UTC-3', 'Etc/GMT+3', 'America/Nao_Existe']) {
      expect(ianaTimezoneSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('horário local HH:MM', () => {
    expect(localTimeSchema.safeParse('08:00').success).toBe(true);
    expect(localTimeSchema.safeParse('24:00').success).toBe(false);
    expect(localTimeSchema.safeParse('8:00').success).toBe(false);
  });

  it('Idempotency-Key com tamanho e alfabeto restritos', () => {
    expect(idempotencyKeySchema.safeParse('7f1f2b0a-1111-4222-8333-944455556666').success).toBe(
      true,
    );
    expect(idempotencyKeySchema.safeParse('curta').success).toBe(false);
    expect(idempotencyKeySchema.safeParse('com espaço inválido').success).toBe(false);
  });
});

describe('erros', () => {
  it('converte issues do Zod em fieldErrors com path por ponto', () => {
    const result = updateUserProfileRequestSchema.safeParse({ phoneE164: '123', timezone: 'x' });
    expect(result.success).toBe(false);
    if (result.success) return;
    const paths = toFieldErrors(result.error.issues).map((f) => f.path);
    expect(paths.sort()).toEqual(['phoneE164', 'timezone']);
  });

  it('envelope exige código conhecido e requestId', () => {
    expect(
      apiErrorSchema.safeParse({
        error: { code: 'validation_failed', message: 'x', requestId: 'r' },
      }).success,
    ).toBe(true);
    expect(
      apiErrorSchema.safeParse({ error: { code: 'teapot', message: 'x', requestId: 'r' } }).success,
    ).toBe(false);
    expect(apiErrorSchema.safeParse({ error: { code: 'not_found', message: 'x' } }).success).toBe(
      false,
    );
  });
});

describe('requests', () => {
  it('perfil: parcial, estrito e com horário silencioso válido', () => {
    expect(updateUserProfileRequestSchema.safeParse({ displayName: 'Ana' }).success).toBe(true);
    expect(updateUserProfileRequestSchema.safeParse({}).success).toBe(false);
    expect(updateUserProfileRequestSchema.safeParse({ role: 'admin' }).success).toBe(false);
    expect(
      updateUserProfileRequestSchema.safeParse({
        quietHoursStartLocal: '20:00',
        quietHoursEndLocal: '20:00',
      }).success,
    ).toBe(false);
  });

  it('consentimento não aceita origem admin_import vinda do cliente', () => {
    const base = { consentType: 'privacy_policy', documentVersion: 'v1', event: 'granted' };
    expect(recordConsentRequestSchema.safeParse({ ...base, source: 'mobile' }).success).toBe(true);
    expect(recordConsentRequestSchema.safeParse({ ...base, source: 'admin_import' }).success).toBe(
      false,
    );
  });

  it('concessão administrativa exige motivo', () => {
    expect(
      grantAdminRoleRequestSchema.safeParse({ userId: 'u1', role: 'admin', reason: '' }).success,
    ).toBe(false);
  });

  it('paginação limita o tamanho da página e aplica default', () => {
    expect(cursorPageQuerySchema.parse({}).limit).toBe(20);
    expect(cursorPageQuerySchema.safeParse({ limit: '101' }).success).toBe(false);
    expect(cursorPageQuerySchema.parse({ limit: '5' }).limit).toBe(5);
  });
});
