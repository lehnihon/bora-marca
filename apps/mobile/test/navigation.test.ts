import { routes, safeNextPath } from '../lib/navigation';

describe('destino após login (deep link não confiável)', () => {
  it('aceita só destinos internos conhecidos', () => {
    expect(safeNextPath('/')).toBe(routes.home);
    expect(safeNextPath('/business')).toBe(routes.business);
    expect(safeNextPath('/account')).toBe(routes.account);
    expect(safeNextPath(['/business', '/account'])).toBe(routes.business);
  });

  it.each([
    'https://evil.example',
    '//evil.example/account',
    'boramarca://account',
    'exp://192.168.0.10:8081/--/account',
    '/account/../admin',
    '/admin',
    'javascript:alert(1)',
    '',
    undefined,
    null,
  ])('recusa %p e cai na conta', (value) => {
    expect(safeNextPath(value)).toBe(routes.account);
  });
});
