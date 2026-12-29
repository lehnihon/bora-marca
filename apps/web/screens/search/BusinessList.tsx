import type { BusinessSummary } from '@bora-marca/contracts';

import { FavoriteButton } from '../../components/FavoriteButton';
import { ProfessionalRow } from '../../components/ProfessionalRow';

export function BusinessList({
  items,
  favorites = [],
}: {
  readonly items: readonly BusinessSummary[];
  readonly favorites?: readonly string[];
}) {
  return (
    <ul className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
      {items.map((business) => (
        <ProfessionalRow
          key={business.id}
          slug={business.slug}
          name={business.name}
          logoUrl={business.logoUrl}
          verified={business.verified}
          professional={business.professional}
          medal={business.medal}
          unclaimed={business.unclaimed}
          distanceBucket={business.distanceBucket}
          action={
            business.unclaimed ? null : (
              <FavoriteButton
                businessId={business.id}
                name={business.name}
                initial={favorites.includes(business.id)}
              />
            )
          }
        />
      ))}
    </ul>
  );
}
