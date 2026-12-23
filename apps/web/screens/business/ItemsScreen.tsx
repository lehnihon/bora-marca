import type { ItemAction, ManagedItem } from '@bora-marca/contracts';
import Link from 'next/link';

import { ButtonLink } from '../../components/ButtonLink';
import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';

const ACTIONS: Readonly<Record<ItemAction, string>> = {
  book: 'Marca horário',
  quote: 'Orçamento',
  order: 'Pedido',
};

export function ItemsScreen({
  businessId,
  items,
}: {
  readonly businessId: string;
  readonly items: readonly ManagedItem[];
}) {
  const base = `${routes.business}/${businessId}`;
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading
        title="Catálogo"
        bell
        info="O catálogo é opcional. Sem itens, seu negócio atende sob consulta."
      />
      {items.length > 0 ? (
        <ul className="divide-y divide-border-subtle border-y border-border-subtle">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 py-3">
              <div className="min-w-0">
                <p className="font-semibold break-words text-ink">{item.name}</p>
                <p className="text-ink-secondary">
                  {ACTIONS[item.action]} · {formatPrice(item)}
                  {item.status === 'draft' ? ' · Rascunho' : null}
                </p>
              </div>
              <Link
                href={`${base}/items/${item.id}`}
                aria-label={`Editar ${item.name}`}
                className="inline-flex min-h-11 items-center font-semibold text-brand-primary"
              >
                Editar
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <div>
        <ButtonLink href={`${base}/items/new`}>Adicionar item</ButtonLink>
      </div>
    </div>
  );
}
