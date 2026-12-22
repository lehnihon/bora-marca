import type { ServiceCategory } from '@bora-marca/contracts';

import type { FieldOption } from '../components/form';

const byName = (a: ServiceCategory, b: ServiceCategory) => a.name.localeCompare(b.name, 'pt-BR');

/** Ordem alfabética com as filhas logo abaixo da mãe, identificadas pelo nome dela. */
export function categoryOptions(categories: readonly ServiceCategory[]): FieldOption[] {
  const known = new Set(categories.map((category) => category.slug));
  const walk = (parent: ServiceCategory | null, path: string): FieldOption[] =>
    categories
      .filter((category) =>
        parent
          ? category.parentSlug === parent.slug
          : !category.parentSlug || !known.has(category.parentSlug),
      )
      .sort(byName)
      .flatMap((category) => {
        const label = path ? `${path} › ${category.name}` : category.name;
        return [{ value: category.slug, label }, ...walk(category, label)];
      });
  return walk(null, '');
}

/** O texto da busca vira filtro de serviço quando é o nome de um deles; senão, busca livre. */
export function readTerm(term: string, options: readonly FieldOption[]) {
  const text = term.trim();
  const lower = text.toLocaleLowerCase('pt-BR');
  const match = options.find((option) => option.label.toLocaleLowerCase('pt-BR') === lower);
  if (match) return { category: match.value, q: undefined };
  return { category: undefined, q: text || undefined };
}
