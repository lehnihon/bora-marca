import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { text, theme } from '../../lib/theme';
import { useRouter } from '../../lib/router';

export function BusinessRow({
  name,
  logoUrl,
  detail,
  slug,
  preset = {},
}: {
  readonly name: string;
  readonly logoUrl: string | null;
  readonly detail: string;
  readonly slug: string;
  readonly preset?: { readonly service?: string; readonly date?: string; readonly time?: string };
}) {
  const router = useRouter();
  return (
    <View style={styles.row}>
      <Avatar name={name} uri={logoUrl} />
      <View style={styles.main}>
        <Text style={text.label}>{name}</Text>
        <Text style={text.small}>{detail}</Text>
      </View>
      <Button
        label="Escolher"
        variant="secondary"
        compact
        accessibilityLabel={`Escolher ${name}`}
        onPress={() => {
          router.push({ pathname: '/book/[slug]', params: { slug, ...preset } });
        }}
      />
    </View>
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
