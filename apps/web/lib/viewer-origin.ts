/** Só o bairro mais próximo fica no aparelho, nunca a posição. */
export const ORIGIN_COOKIE = 'bm_from';

const SLUG = /^[a-z0-9-]{1,80}$/;

export function originSlug(value: string | undefined): string | undefined {
  return value && SLUG.test(value) ? value : undefined;
}

/** `?from=` para a API medir a distância; vazio quando a pessoa não informou. */
export function originQuery(slug: string | undefined): string {
  return slug ? `?from=${slug}` : '';
}
