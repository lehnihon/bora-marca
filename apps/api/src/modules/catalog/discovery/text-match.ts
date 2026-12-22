/**
 * Busca textual em português sobre o que o negócio publica: ignora acentos e caixa, e cada termo casa com o começo de
 * uma palavra (“eletric” acha “Elétrica”). Não reduz plural: “disjuntores” não acha “disjuntor”.
 */
const STOPWORDS = new Set([
  'a',
  'as',
  'o',
  'os',
  'e',
  'de',
  'da',
  'das',
  'do',
  'dos',
  'em',
  'para',
]);

const words = (text: string): string[] =>
  text
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

export function searchTerms(query: string): string[] {
  const all = words(query);
  const meaningful = all.filter((word) => !STOPWORDS.has(word));
  return meaningful.length > 0 ? meaningful : all;
}

export interface SearchableText {
  readonly name: string;
  /** Itens publicados, categorias e descrições dos itens. */
  readonly offer: readonly string[];
  readonly description: string | null;
}

const contains = (haystack: readonly string[], terms: readonly string[]) =>
  terms.every((term) => haystack.some((word) => word.startsWith(term)));

/** Correspondência 0–1: no nome vale mais que na oferta, que vale mais que na descrição. Zero não casa. */
export function textMatch(terms: readonly string[], text: SearchableText): number {
  if (terms.length === 0) return 0;
  const name = words(text.name);
  if (contains(name, terms)) return 1;
  const offer = [...name, ...text.offer.flatMap(words)];
  if (contains(offer, terms)) return 0.8;
  return contains([...offer, ...words(text.description ?? '')], terms) ? 0.6 : 0;
}

/** Todos os termos começam alguma palavra do nome. */
export const nameMatches = (terms: readonly string[], name: string): boolean =>
  terms.length > 0 && contains(words(name), terms);

export const mentions = (terms: readonly string[], value: string): boolean =>
  terms.length > 0 && terms.some((term) => words(value).some((word) => word.startsWith(term)));
