import { View } from 'react-native';

import { Heading } from '../../components/Heading';
import { EmptyState } from '../../components/EmptyState';
import { FavoriteButton } from '../../components/FavoriteButton';
import { ProfessionalRow } from '../../components/ProfessionalRow';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { loadFavorites } from '../../lib/api/client-app';
import { useRouter } from '../../lib/router';

export function FavoritesScreen() {
  const router = useRouter();
  const { resource, reload } = useResource('favorites', loadFavorites);
  return (
    <Screen>
      <Heading back title="Favoritos" />
      <ResourceView
        shape="rows"
        resource={resource}
        loading="Carregando favoritos…"
        onRetry={reload}
      >
        {(items) =>
          items.length === 0 ? (
            <EmptyState icon="heart-outline" title="Nenhum favorito ainda">
              Toque no coração de um profissional para guardá-lo aqui.
            </EmptyState>
          ) : (
            <View>
              {items.map((item) => (
                <ProfessionalRow
                  key={item.businessId}
                  name={item.name}
                  logoUrl={item.logoUrl}
                  verified={item.verified}
                  professional={item.professional}
                  medal={item.medal}
                  distanceBucket={item.distanceBucket}
                  onOpen={() => {
                    router.push({ pathname: '/profiles/[slug]', params: { slug: item.slug } });
                  }}
                  action={<FavoriteButton businessId={item.businessId} name={item.name} initial />}
                />
              ))}
            </View>
          )
        }
      </ResourceView>
    </Screen>
  );
}
