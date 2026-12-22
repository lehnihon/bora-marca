import type { FavoriteBusiness } from '@bora-marca/contracts';
import Link from 'next/link';

import { BusinessMark } from '../../components/BusinessMark';
import { FavoriteButton } from '../../components/FavoriteButton';
import { PageHeading } from '../../components/PageHeading';

export function FavoritesScreen({ items }: { readonly items: readonly FavoriteBusiness[] }) {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <PageHeading title="Favoritos" />
      {items.length === 0 ? (
        <p className="text-ink-secondary">
          Toque no coração de um profissional para guardá-lo aqui.
        </p>
      ) : null}
      <ul className="divide-y divide-border-subtle">
        {items.map((item) => (
          <li key={item.businessId} className="flex items-center gap-3 py-3">
            <BusinessMark name={item.name} url={item.logoUrl} />
            <div className="min-w-0 flex-1">
              <Link href={`/profiles/${item.slug}`} className="font-semibold break-words text-ink">
                {item.name}
              </Link>
              {item.bookable ? (
                <p>
                  <Link href={`/profiles/${item.slug}/book`} className="font-semibold">
                    Marcar horário
                  </Link>
                </p>
              ) : null}
            </div>
            <FavoriteButton businessId={item.businessId} name={item.name} initial />
          </li>
        ))}
      </ul>
    </div>
  );
}
