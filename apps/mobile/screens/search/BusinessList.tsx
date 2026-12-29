import type { BusinessSummary } from '@bora-marca/contracts';
import { View } from 'react-native';

import { FavoriteButton } from '../../components/FavoriteButton';
import { ProfessionalRow } from '../../components/ProfessionalRow';
import { useRouter } from '../../lib/router';

export function BusinessList({
  items,
  favorites = [],
}: {
  readonly items: readonly BusinessSummary[];
  /** Ids dos negócios favoritados. */
  readonly favorites?: readonly string[];
}) {
  const router = useRouter();
  return (
    <View>
      {items.map((business) => (
        <ProfessionalRow
          key={business.id}
          name={business.name}
          logoUrl={business.logoUrl}
          verified={business.verified}
          professional={business.professional}
          medal={business.medal}
          unclaimed={business.unclaimed}
          distanceBucket={business.distanceBucket}
          onOpen={() => {
            router.push({
              pathname: business.unclaimed ? '/unclaimed/[slug]' : '/profiles/[slug]',
              params: { slug: business.slug },
            });
          }}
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
    </View>
  );
}
