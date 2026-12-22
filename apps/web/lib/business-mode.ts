const PATH = /^\/business\/([0-9a-f-]{36})(?:\/([a-z-]+))?/;

/** Aba do modo profissional a que cada área do negócio pertence. */
const AREAS: Readonly<Record<string, string>> = {
  today: 'today',
  opportunities: 'opportunities',
  requests: 'opportunities',
  agenda: 'agenda',
  services: 'services',
  products: 'services',
  orders: 'services',
};

/** `null` fora das telas de um negócio: ali valem as abas de cliente. */
export function businessMode(pathname: string) {
  const match = PATH.exec(pathname);
  if (!match?.[1]) return null;
  // Cadastro, local, equipe, horários e promoções ficam em "Negócio".
  return { businessId: match[1], area: match[2] ? (AREAS[match[2]] ?? '') : '' };
}
