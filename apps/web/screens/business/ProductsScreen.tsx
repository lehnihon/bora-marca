import type { ManagedProduct } from '@bora-marca/contracts';
import Link from 'next/link';

import { ButtonLink } from '../../components/ButtonLink';
import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import { BackLink } from './BackLink';

export function ProductsScreen({
  businessId,
  products,
}: {
  readonly businessId: string;
  readonly products: readonly ManagedProduct[];
}) {
  const base = `${routes.business}/${businessId}`;
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <BackLink href={base}>Voltar ao negócio</BackLink>
      <PageHeading
        title="Produtos"
        lead="O catálogo é opcional. Cadastre o que você vende, pronto ou por encomenda."
      />
      {products.length > 0 ? (
        <ul className="divide-y divide-border-subtle border-y border-border-subtle">
          {products.map((product) => (
            <li
              key={product.id}
              className="flex flex-wrap items-center justify-between gap-x-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-semibold break-words text-ink">{product.name}</p>
                <p className="text-ink-secondary">
                  {formatPrice(product)}
                  {product.status === 'draft' ? ' · Rascunho' : null}
                  {product.isAvailable ? null : ' · Em falta'}
                </p>
              </div>
              <Link
                href={`${base}/products/${product.id}`}
                aria-label={`Editar ${product.name}`}
                className="inline-flex min-h-11 items-center font-semibold text-brand-primary underline"
              >
                Editar
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <div>
        <ButtonLink href={`${base}/products/new`}>Adicionar produto</ButtonLink>
      </div>
    </div>
  );
}
