import type { AdminRole } from '@bora-marca/contracts';

/** Rotas do backoffice (inglês, ARCHITECTURE §5.3). */
export const routes = {
  overview: '/',
  access: '/access',
  claims: '/claims',
  businesses: '/businesses',
  profileRequests: '/profile-requests',
  deliveries: '/deliveries',
  disputes: '/disputes',
  trackingAccess: '/tracking-access',
  reviewReports: '/review-reports',
  promotionReports: '/promotion-reports',
  subscriptions: '/subscriptions',
  planPrices: '/plan-prices',
  bookingRules: '/booking-rules',
  credits: '/credits',
  points: '/points',
  catalog: '/catalog',
  signIn: '/sign-in',
} as const;

export interface AdminModule {
  readonly href: string;
  readonly label: string;
  /** Papéis que enxergam o módulo; a API revalida em toda chamada. */
  readonly roles: readonly AdminRole[];
}

/** Módulos existentes. As filas de moderação e de dados pessoais entram com suas tasks. */
export const adminModules: readonly AdminModule[] = [
  { href: routes.overview, label: 'Visão geral', roles: ['support_agent', 'moderator', 'admin'] },
  { href: routes.claims, label: 'Reivindicações', roles: ['moderator', 'admin'] },
  { href: routes.businesses, label: 'Perfis novos', roles: ['moderator', 'admin'] },
  { href: routes.profileRequests, label: 'Correções e remoções', roles: ['moderator', 'admin'] },
  { href: routes.reviewReports, label: 'Avaliações denunciadas', roles: ['moderator', 'admin'] },
  { href: routes.promotionReports, label: 'Promoções denunciadas', roles: ['moderator', 'admin'] },
  { href: routes.disputes, label: 'Conclusões contestadas', roles: ['support_agent', 'admin'] },
  {
    href: routes.trackingAccess,
    label: 'Localização em atendimento',
    roles: ['support_agent', 'admin'],
  },
  { href: routes.deliveries, label: 'Avisos com falha', roles: ['support_agent', 'admin'] },
  { href: routes.catalog, label: 'Cidades e categorias', roles: ['admin'] },
  { href: routes.bookingRules, label: 'Regras de reserva', roles: ['admin'] },
  { href: routes.planPrices, label: 'Preços dos planos', roles: ['admin'] },
  { href: routes.subscriptions, label: 'Planos concedidos', roles: ['admin'] },
  { href: routes.credits, label: 'Créditos', roles: ['admin'] },
  { href: routes.points, label: 'Pontos', roles: ['admin'] },
  { href: routes.access, label: 'Acessos administrativos', roles: ['admin'] },
];

export function hasAnyRole(granted: readonly AdminRole[], required: readonly AdminRole[]): boolean {
  return required.some((role) => granted.includes(role));
}

export function modulesFor(granted: readonly AdminRole[]): readonly AdminModule[] {
  return adminModules.filter((module) => hasAnyRole(granted, module.roles));
}

export const roleLabels: Record<AdminRole, string> = {
  support_agent: 'Suporte',
  moderator: 'Moderação',
  admin: 'Administração',
};

/** Destino pós-login seguro: só caminhos relativos do próprio backoffice. */
export function safeNextPath(value: string | string[] | undefined | null): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) {
    return routes.overview;
  }
  try {
    const url = new URL(raw, 'http://admin.invalid');
    if (url.origin !== 'http://admin.invalid') return routes.overview;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return routes.overview;
  }
}
