import { StyleSheet, Text, View } from 'react-native';

import { Heading } from '../../components/Heading';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { FavoriteButton } from '../../components/FavoriteButton';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { loadFavorites } from '../../lib/api/client-app';
import { text, theme } from '../../lib/theme';
import { useRouter } from '../../lib/router';

export function FavoritesScreen() {
  const router = useRouter();
  const { resource, reload } = useResource('favorites', loadFavorites);
  return (
    <Screen>
      <Heading title="Favoritos" />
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
                <View key={item.businessId} style={styles.row}>
                  <Avatar name={item.name} uri={item.logoUrl} />
                  <View style={styles.main}>
                    <Text style={text.label}>{item.name}</Text>
                    <Button
                      label={item.bookable ? 'Marcar horário' : 'Ver perfil'}
                      variant="text"
                      compact
                      accessibilityLabel={`${item.bookable ? 'Marcar horário com' : 'Ver perfil de'} ${item.name}`}
                      onPress={() => {
                        router.push({
                          pathname: item.bookable ? '/book/[slug]' : '/profiles/[slug]',
                          params: { slug: item.slug },
                        });
                      }}
                    />
                  </View>
                  <FavoriteButton businessId={item.businessId} name={item.name} initial />
                </View>
              ))}
            </View>
          )
        }
      </ResourceView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    paddingVertical: theme.space[3],
    borderBottomWidth: 1,
    borderBottomColor: theme.color.borderSubtle,
  },
  main: { flex: 1 },
});
