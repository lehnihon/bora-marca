/** Rotas do web app (inglês, ARCHITECTURE §5.3). */
export const routes = {
  home: '/',
  search: '/search',
  book: '/book',
  business: '/business',
  claims: '/claims',
  appointments: '/appointments',
  requests: '/requests',
  orders: '/orders',
  notifications: '/notifications',
  signIn: '/sign-in',
  signUp: '/sign-up',
  account: '/account',
  plans: '/account/plan',
} as const;

/**
 * Destino pós-login seguro: só caminhos relativos do próprio app. Bloqueia `//host`, `/\\host`
 * e esquemas, evitando open redirect pelo parâmetro `next`.
 */
export function safeNextPath(value: string | string[] | undefined | null): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) {
    return routes.account;
  }
  try {
    const url = new URL(raw, 'http://app.invalid');
    if (url.origin !== 'http://app.invalid') return routes.account;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return routes.account;
  }
}

/** Cidade em que o produto abre; aparece no topo das telas das abas. */
export const LAUNCH_CITY = 'Socorro-SP';
