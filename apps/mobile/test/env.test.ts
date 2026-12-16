import { APP_ORIGIN, resolveApiUrl } from '../lib/env';

describe('configuração pública do app', () => {
  it('usa localhost só em desenvolvimento', () => {
    expect(resolveApiUrl(undefined, true)).toBe('http://localhost:3000');
    expect(() => resolveApiUrl(undefined, false)).toThrow(/obrigatória/);
  });

  it('exige origem sem caminho e https fora de desenvolvimento', () => {
    expect(resolveApiUrl('https://api.boramarca.app/', false)).toBe('https://api.boramarca.app');
    expect(() => resolveApiUrl('https://api.boramarca.app/v1', false)).toThrow(/sem caminho/);
    expect(() => resolveApiUrl('http://api.boramarca.app', false)).toThrow(/https/);
    expect(resolveApiUrl('http://10.0.2.2:3000', true)).toBe('http://10.0.2.2:3000');
  });

  it('origem confiável do app é o scheme exato registrado', () => {
    expect(APP_ORIGIN).toBe('boramarca://');
  });
});
