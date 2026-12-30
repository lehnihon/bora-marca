import type { FavoriteBusiness } from '@bora-marca/contracts';

import { FavoriteButton } from '../../components/FavoriteButton';
import { PageHeading } from '../../components/PageHeading';
import { ProfessionalRow } from '../../components/ProfessionalRow';

export function FavoritesScreen({ items }: { readonly items: readonly FavoriteBusiness[] }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading back="/account" title="Favoritos" />
      {items.length === 0 ? (
        <p className="text-ink-secondary">
          Toque no coração de um profissional para guardá-lo aqui.
        </p>
      ) : null}
      <ul>
        {items.map((item) => (
          <ProfessionalRow
            key={item.businessId}
            slug={item.slug}
            name={item.name}
            logoUrl={item.logoUrl}
            verified={item.verified}
            professional={item.professional}
            medal={item.medal}
            distanceBucket={item.distanceBucket}
            action={<FavoriteButton businessId={item.businessId} name={item.name} initial />}
          />
        ))}
      </ul>
    </div>
  );
}
