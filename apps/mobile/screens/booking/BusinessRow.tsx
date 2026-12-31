import type { Medal } from '@bora-marca/contracts';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  HighlightAvatar,
  highlightLabels,
  highlightStripe,
  HighlightTags,
} from '../../components/Highlights';
import { text, theme } from '../../lib/theme';
import { useRouter } from '../../lib/router';
import { useSink } from '../../lib/motion';

export function BusinessRow({
  name,
  logoUrl,
  detail,
  slug,
  preset = {},
  professional = false,
  medal = null,
}: {
  readonly professional?: boolean;
  readonly medal?: Medal | null;
  readonly name: string;
  readonly logoUrl: string | null;
  readonly detail: string;
  readonly slug: string;
  readonly preset?: {
    readonly items?: string;
    readonly date?: string;
    readonly startsAt?: string | undefined;
    readonly from?: string;
  };
}) {
  const router = useRouter();
  const sink = useSink();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, ...highlightLabels(professional, medal), detail]
        .filter(Boolean)
        .join(', ')}
      style={({ pressed }) => [
        styles.row,
        professional ? highlightStripe : null,
        pressed ? sink : null,
      ]}
      onPress={() => {
        router.push({ pathname: '/book/[slug]', params: { slug, ...preset } });
      }}
    >
      <HighlightAvatar name={name} uri={logoUrl} medal={medal} />
      <View style={styles.main}>
        <Text style={text.label}>{name}</Text>
        <HighlightTags professional={professional} medal={medal} />
        <Text style={text.small}>{detail}</Text>
      </View>
    </Pressable>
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
  main: { flex: 1, gap: theme.space[1] },
});
