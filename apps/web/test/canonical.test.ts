import { describe, expect, it } from 'vitest';

import { formMasks } from '../components/form/masks';
import { fromPhoneE164, toIsoDate, toMinorUnits, toPhoneE164 } from '../lib/forms/canonical';
import { safeNextPath } from '../lib/navigation';
import { resolveServerEnv } from '../lib/server-env';
import {
  profileFormSchema,
  toProfileFormValues,
  toUpdateProfileRequest,
} from '../screens/account/profile-form';
import { updateUserProfileRequestSchema } from '@bora-marca/contracts';

describe('máscaras do kit (Bit Form) e DTO canônico', () => {
  it('telefone: exibição mascarada, valor em dígitos, DTO em E.164', () => {
    const digits: unknown = formMasks.phone.parse('(19) 98765-4321');
    expect(digits).toBe('19987654321');
    expect(formMasks.phone.format(digits)).toBe('(19) 98765-4321');
    expect(toPhoneE164(String(digits))).toBe('+5519987654321');
    expect(fromPhoneE164('+5519987654321')).toBe('19987654321');
    expect(toPhoneE164('')).toBeNull();
  });

  it('CEP guarda só dígitos', () => {
    expect(formMasks.cep.parse('13960-000')).toBe('13960000');
    expect(formMasks.cep.format('13960000')).toBe('13960-000');
  });

  it('hora guarda HH:MM e reformata o próprio valor', () => {
    expect(formMasks.time.parse('2200')).toBe('22:00');
    expect(formMasks.time.format('22:00')).toBe('22:00');
  });

  it('data guarda DD/MM/AAAA, reformata o próprio valor e só vira ISO se existir', () => {
    expect(formMasks.date.parse('15122026')).toBe('15/12/2026');
    expect(formMasks.date.format('15/12/2026')).toBe('15/12/2026');
    expect(toIsoDate('15/12/2026')).toBe('2026-12-15');
    expect(toIsoDate('31/02/2026')).toBeNull();
    expect(toIsoDate('2026-12-15')).toBeNull();
  });

  it('dinheiro: reais do maskBRL → centavos inteiros', () => {
    const reais: unknown = formMasks.money.parse('R$ 1.234,56');
    expect(reais).toBe(1234.56);
    expect(toMinorUnits(Number(reais))).toBe(123456);
    expect(toMinorUnits(0.1 + 0.2)).toBe(30);
  });

  it('perfil: valores do formulário viram um PATCH aceito pelo contrato', () => {
    const values = toProfileFormValues({
      id: '7f1f2b0a-1111-4222-8333-944455556666',
      photoUrl: null,
      userId: 'u1',
      displayName: 'Ana',
      phoneE164: null,
      locale: 'pt-BR',
      timezone: 'America/Sao_Paulo',
      quietHoursStartLocal: '22:00',
      quietHoursEndLocal: '08:00',
    });
    const filled = { ...values, phone: '19987654321' };
    expect(profileFormSchema.safeParse(filled).success).toBe(true);
    const body = toUpdateProfileRequest(filled);
    expect(body.phoneE164).toBe('+5519987654321');
    expect(updateUserProfileRequestSchema.safeParse(body).success).toBe(true);
    expect(profileFormSchema.safeParse({ ...filled, quietHoursEndLocal: '22:00' }).success).toBe(
      false,
    );
  });
});

describe('navegação e ambiente', () => {
  it('safeNextPath bloqueia open redirect', () => {
    expect(safeNextPath('/account?tab=1')).toBe('/account?tab=1');
    for (const value of [
      '//evil.com',
      '/\\evil.com',
      'https://evil.com',
      'javascript:alert(1)',
      '',
      undefined,
    ]) {
      expect(safeNextPath(value)).toBe('/account');
    }
  });

  it('API_INTERNAL_URL tem padrão só em ambientes locais e não aceita caminho', () => {
    expect(resolveServerEnv({}).apiInternalUrl).toBe('http://localhost:3000');
    expect(() => resolveServerEnv({ APP_ENV: 'production' })).toThrow(/obrigatória/);
    expect(() =>
      resolveServerEnv({ APP_ENV: 'staging', API_INTERNAL_URL: 'https://api.example/api' }),
    ).toThrow(/sem caminho/);
    expect(() =>
      resolveServerEnv({ APP_ENV: 'production', API_INTERNAL_URL: 'https://api.example' }),
    ).toThrow(/WEB_PUBLIC_URL/);
    const production = resolveServerEnv({
      APP_ENV: 'production',
      API_INTERNAL_URL: 'https://api.example',
      WEB_PUBLIC_URL: 'https://boramarca.example/',
    });
    expect(production).toMatchObject({ indexable: true, publicUrl: 'https://boramarca.example' });
  });
});
