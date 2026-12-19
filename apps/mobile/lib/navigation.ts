/** Rotas do app (inglês, ARCHITECTURE §5.3), espelhando as jornadas do web. */
export const routes = {
  home: '/',
  search: '/search',
  appointments: '/appointments',
  requests: '/requests',
  orders: '/orders',
  business: '/business',
  account: '/account',
  plans: '/plan',
  points: '/points',
  signIn: '/sign-in',
  signUp: '/sign-up',
} as const;

/** Destinos aceitos após login: lista fechada, sem URL externa nem parâmetros arbitrários. */
const NEXT_ALLOWED: readonly string[] = [
  routes.home,
  routes.search,
  routes.appointments,
  routes.requests,
  routes.orders,
  routes.business,
  routes.account,
  routes.plans,
  routes.points,
];

/**
 * `next` vem de deep link ou de parâmetro de rota, portanto não é confiável: só destinos internos
 * conhecidos passam; qualquer outro valor (URL, `//host`, scheme, caminho desconhecido) cai na conta.
 */
export function safeNextPath(value: string | string[] | undefined | null): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && NEXT_ALLOWED.includes(raw) ? raw : routes.account;
}
