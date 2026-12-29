import type { AdminRole } from '@bora-marca/contracts';

/**
 * Usuários sintéticos de desenvolvimento (DATABASE_SCHEMA §10.2). Domínio `.test` é reservado e não entrega
 * e-mail. Negócios sintéticos ficam em `SEED_BUSINESSES`.
 */
export const SEED_USERS: readonly {
  email: string;
  name: string;
  adminRoles: readonly AdminRole[];
}[] = [
  { email: 'cliente@bora-marca.test', name: 'Cliente Exemplo', adminRoles: [] },
  { email: 'profissional@bora-marca.test', name: 'Profissional Exemplo', adminRoles: [] },
  { email: 'suporte@bora-marca.test', name: 'Suporte Exemplo', adminRoles: ['support_agent'] },
  { email: 'moderacao@bora-marca.test', name: 'Moderação Exemplo', adminRoles: ['moderator'] },
  { email: 'admin@bora-marca.test', name: 'Admin Exemplo', adminRoles: ['admin'] },
];

/** Dono dos negócios sintéticos. */
export const SEED_OWNER_EMAIL = 'profissional@bora-marca.test';

export const SEED_CITY = { name: 'Socorro', slug: 'socorro', stateCode: 'SP' } as const;

/** Segunda cidade sintética, para ver o isolamento entre cidades no desenvolvimento. */
export const SEED_OTHER_CITY = {
  name: 'Cidade de Teste',
  slug: 'cidade-de-teste',
  stateCode: 'SP',
} as const;

export const SEED_PRODUCT_CATEGORIES = [
  { slug: 'alimentos', name: 'Alimentos' },
  { slug: 'materiais-eletricos', name: 'Materiais elétricos' },
];

export const SEED_CATEGORIES = [
  { slug: 'reformas', name: 'Reformas', parent: null },
  { slug: 'eletrica', name: 'Elétrica', parent: 'reformas' },
  { slug: 'encanamento', name: 'Encanamento', parent: 'reformas' },
] as const;

/** Negócios **fictícios**, sem telefone nem endereço, posicionados no centroide de bairros reais. */
export const SEED_BUSINESSES = [
  {
    slug: 'eletrica-exemplo-central',
    name: 'Elétrica Exemplo Central',
    category: 'eletrica',
    neighborhood: 'centro',
  },
  {
    slug: 'eletrica-exemplo-norte',
    name: 'Elétrica Exemplo Norte',
    category: 'eletrica',
    neighborhood: 'lavras-de-baixo',
  },
  {
    slug: 'hidraulica-exemplo-rural',
    name: 'Hidráulica Exemplo Rural',
    category: 'encanamento',
    neighborhood: 'lavras-de-cima',
  },
] as const;

/** Perfil fictício de fonte pública, para exercitar a página não reivindicada. */
export const SEED_UNCLAIMED = {
  slug: 'pintor-exemplo-sem-dono',
  name: 'Pintor Exemplo',
  category: 'reformas',
  district: 'Centro',
  phoneE164: '+5519900000000',
  email: 'contato@pintor-exemplo.test',
} as const;

/** Um perfil na segunda cidade, para o isolamento ter o que vazar. */
export const SEED_OTHER_BUSINESS = {
  slug: 'eletrica-exemplo-outra-cidade',
  name: 'Elétrica Exemplo Outra Cidade',
  category: 'eletrica',
} as const;

/** Negócios fictícios de comida: itens de preço fixo, para montar um pedido de ponta a ponta. */
export const SEED_FOOD = [
  {
    slug: 'doceria-exemplo',
    name: 'Doceria Exemplo',
    neighborhood: 'centro',
    description: 'Doces e bolos sob encomenda. Negócio fictício de desenvolvimento.',
    items: [
      { slug: 'brigadeiro', name: 'Brigadeiro', priceMinor: 300, art: 'brigadeiro' },
      { slug: 'bolo-de-pote', name: 'Bolo de pote', priceMinor: 1200, art: 'cake' },
    ],
  },
  {
    slug: 'marmitaria-exemplo',
    name: 'Marmitaria Exemplo',
    neighborhood: 'lavras-de-baixo',
    description: 'Marmitas para retirar no almoço. Negócio fictício de desenvolvimento.',
    items: [
      { slug: 'marmita-da-casa', name: 'Marmita da casa', priceMinor: 2200, art: 'lunch' },
      { slug: 'marmita-vegetariana', name: 'Marmita vegetariana', priceMinor: 2000, art: 'veggie' },
    ],
  },
  {
    slug: 'padaria-exemplo',
    name: 'Padaria Exemplo',
    neighborhood: 'lavras-de-cima',
    description: 'Pães do dia para retirada. Negócio fictício de desenvolvimento.',
    items: [
      { slug: 'pao-caseiro', name: 'Pão caseiro', priceMinor: 1400, art: 'bread' },
      { slug: 'pao-de-queijo', name: 'Pão de queijo (6 un.)', priceMinor: 900, art: 'cheeseBread' },
    ],
  },
] as const;

/** Ilustração de cada negócio do seed (nunca foto real). */
export const SEED_BUSINESS_ART = {
  'eletrica-exemplo-central': 'tools',
  'eletrica-exemplo-norte': 'tools',
  'hidraulica-exemplo-rural': 'pipes',
  'doceria-exemplo': 'doceria',
  'marmitaria-exemplo': 'marmitaria',
  'padaria-exemplo': 'padaria',
} as const;
