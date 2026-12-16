import { describe, expect, it } from 'vitest';

import { resolveSiteConfig } from '../lib/site-config.js';

describe('resolveSiteConfig', () => {
  it('usa localhost só em development/ci e não indexa', () => {
    const config = resolveSiteConfig({ APP_ENV: 'ci' });
    expect(config.siteUrl.origin).toBe('http://localhost:3001');
    expect(config.webAppUrl.origin).toBe('http://localhost:3002');
    expect(config.indexable).toBe(false);
  });

  it('exige URLs https fora de development/ci', () => {
    expect(() => resolveSiteConfig({ APP_ENV: 'production' })).toThrow(/SITE_URL/);
    expect(() =>
      resolveSiteConfig({
        APP_ENV: 'production',
        SITE_URL: 'http://exemplo.test',
        WEB_APP_URL: 'https://app.exemplo.test',
      }),
    ).toThrow(/https/);
  });

  it('indexa somente em produção', () => {
    const urls = { SITE_URL: 'https://exemplo.test', WEB_APP_URL: 'https://app.exemplo.test' };
    expect(resolveSiteConfig({ APP_ENV: 'production', ...urls }).indexable).toBe(true);
    expect(resolveSiteConfig({ APP_ENV: 'staging', ...urls }).indexable).toBe(false);
  });

  it('só aceita links de loja https e omite os ausentes', () => {
    const config = resolveSiteConfig({ APP_ENV: 'development' });
    expect(config.appStoreUrl).toBeUndefined();
    expect(() => resolveSiteConfig({ APP_STORE_URL: 'javascript:alert(1)' })).toThrow(/https/);
  });
});
