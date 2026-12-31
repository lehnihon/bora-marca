/** Negócio que abre ao entrar, escolhido neste navegador. Só o id, sem dado pessoal. */
export const DEFAULT_BUSINESS_COOKIE = 'bm_business';

/** O escolhido, se ainda for da conta; senão o primeiro. */
export function pickBusiness<T extends { readonly id: string }>(
  businesses: readonly T[],
  preferred: string | undefined,
): T | undefined {
  return businesses.find((item) => item.id === preferred) ?? businesses[0];
}
