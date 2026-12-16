import { describe, expect, it } from 'vitest';

import { ConfigError, loadConfig } from './env.js';

const base = {
  APP_ENV: 'development',
  API_PUBLIC_URL: 'http://localhost:3000',
  DATABASE_URL: 'postgres://u:p@localhost:5432/db',
  BETTER_AUTH_SECRET: 'dev_only_secret_change_me_0123456789abcdef',
  TRUSTED_ORIGINS: 'http://localhost:3001, http://localhost:3002',
};

describe('loadConfig', () => {
  it('aplica defaults seguros em desenvolvimento', () => {
    const config = loadConfig(base);
    expect(config.trustedOrigins).toEqual(['http://localhost:3001', 'http://localhost:3002']);
    expect(config.swaggerEnabled).toBe(true);
    expect(config.trustProxyHops).toBe(0);
    expect(config.mail.transport).toBe('file');
  });

  it('Swagger fica desligado por padrão fora de development', () => {
    expect(loadConfig({ ...base, APP_ENV: 'ci' }).swaggerEnabled).toBe(false);
  });

  it('recusa origem com caminho ou curinga', () => {
    expect(() => loadConfig({ ...base, TRUSTED_ORIGINS: 'http://localhost:3001/app' })).toThrow(
      ConfigError,
    );
    expect(() => loadConfig({ ...base, TRUSTED_ORIGINS: '*' })).toThrow(ConfigError);
    for (const invalid of [
      'http://',
      'javascript://',
      'boramarca://callback',
      'Bora Marca://',
      'exp://*',
    ]) {
      expect(() => loadConfig({ ...base, TRUSTED_ORIGINS: invalid }), invalid).toThrow(ConfigError);
    }
  });

  it('aceita scheme exato de app nativo (expo-origin e deep links)', () => {
    expect(
      loadConfig({ ...base, TRUSTED_ORIGINS: 'http://localhost:3002, boramarca://' })
        .trustedOrigins,
    ).toEqual(['http://localhost:3002', 'boramarca://']);
  });

  it('recusa segredo curto e não ecoa valores nas mensagens', () => {
    try {
      loadConfig({ ...base, BETTER_AUTH_SECRET: 'curto-demais' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      expect((error as Error).message).toContain('BETTER_AUTH_SECRET');
      expect((error as Error).message).not.toContain('curto-demais');
      expect((error as Error).message).not.toContain('postgres://u:p');
    }
  });

  it('fora de ambiente local exige https, segredo próprio e adapter real de e-mail', () => {
    try {
      loadConfig({ ...base, APP_ENV: 'production' });
      expect.unreachable();
    } catch (error) {
      const message = (error as Error).message;
      expect(message).toContain('API_PUBLIC_URL');
      expect(message).toContain('BETTER_AUTH_SECRET');
      expect(message).toContain('MAIL_TRANSPORT');
    }
  });
});

describe('fila', () => {
  it('é inline no ambiente local e exige REDIS_URL com bullmq', () => {
    expect(loadConfig(base).queue).toEqual({ driver: 'inline' });
    expect(() => loadConfig({ ...base, QUEUE_DRIVER: 'bullmq' })).toThrow(/REDIS_URL/);
    expect(
      loadConfig({ ...base, QUEUE_DRIVER: 'bullmq', REDIS_URL: 'redis://localhost:6379' }).queue,
    ).toMatchObject({ driver: 'bullmq', prefix: 'bora' });
  });
});
