import { offerKindSchema, priceFilterSchema, type ServiceCategory } from '@bora-marca/contracts';
import { z } from 'zod';

import type { FieldOption } from '../../components/form';

export const ANY = 'any';

export const searchFormSchema = z.object({
  city: z.string(),
  term: z.string().trim().max(80, 'Use no máximo 80 caracteres.'),
  q: z
    .string()
    .trim()
    .max(80, 'Use no máximo 80 caracteres.')
    .refine((value) => value.length !== 1, 'Digite pelo menos 2 letras.'),
  category: z.string(),
  neighborhood: z.string(),
  offer: z.string(),
  price: z.string(),
});
export type SearchFormValues = z.infer<typeof searchFormSchema>;

export const initialSearch = (city: string): SearchFormValues => ({
  city,
  term: '',
  q: '',
  category: ANY,
  neighborhood: ANY,
  offer: ANY,
  price: ANY,
});

/** Só o que foi escolhido vai na consulta. */
export function searchQuery(values: SearchFormValues, cursor?: string): string {
  const params: [string, string | undefined][] = [
    ['q', values.q.trim() || undefined],
    ['category', values.category === ANY ? undefined : values.category],
    ['neighborhood', values.neighborhood === ANY ? undefined : values.neighborhood],
    ['offer', offerKindSchema.safeParse(values.offer).data],
    ['price', priceFilterSchema.safeParse(values.price).data],
    ['cursor', cursor],
  ];
  return params
    .flatMap(([key, value]) => (value ? [`${key}=${encodeURIComponent(value)}`] : []))
    .join('&');
}

export const OFFER_OPTIONS: FieldOption[] = [
  { value: ANY, label: 'Qualquer tipo' },
  { value: 'scheduled_service', label: 'Serviço com horário marcado' },
  { value: 'quote_service', label: 'Serviço sob orçamento' },
  { value: 'product', label: 'Produto a pronta entrega' },
  { value: 'preorder', label: 'Encomenda' },
];

export const PRICE_OPTIONS: FieldOption[] = [
  { value: ANY, label: 'Com ou sem preço' },
  { value: 'informed', label: 'Com preço de referência' },
  { value: 'on_request', label: 'Sob consulta' },
];

/** Ordem alfabética com o nome da categoria mãe na frente. */
export function categoryOptions(categories: readonly ServiceCategory[]): FieldOption[] {
  const names = new Map(categories.map((item) => [item.slug, item.name]));
  return categories
    .map((item) => {
      const parent = item.parentSlug ? names.get(item.parentSlug) : undefined;
      return { value: item.slug, label: parent ? `${parent} › ${item.name}` : item.name };
    })
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}
