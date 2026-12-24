import type { BusinessSuggestions } from '@bora-marca/contracts';
import { Text, View } from 'react-native';

import { ListGroup } from '../../components/ListGroup';
import { ListRow } from '../../components/ListRow';
import { text, theme } from '../../lib/theme';
import { useRouter } from '../../lib/router';

/** Perfis pré-cadastrados parecidos; cada um leva à página onde se reivindica. */
export function Suggestions({
  title,
  note,
  items,
}: {
  readonly title: string;
  readonly note: string;
  readonly items: BusinessSuggestions['items'];
}) {
  const router = useRouter();
  return (
    <View style={{ gap: theme.space[2] }}>
      <Text style={text.heading} accessibilityRole="header">
        {title}
      </Text>
      <Text style={text.small}>{note}</Text>
      <ListGroup>
        {items.map((item) => (
          <ListRow
            key={item.slug}
            title={item.name}
            icon="storefront-outline"
            onPress={() => {
              router.push({ pathname: '/unclaimed/[slug]', params: { slug: item.slug } });
            }}
          />
        ))}
      </ListGroup>
    </View>
  );
}
