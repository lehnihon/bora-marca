import { Image, View } from 'react-native';

import { theme } from '../lib/theme';

/** Fotos do negócio ou de um item, em linha com quebra. */
export function PhotoStrip({
  urls,
  alts,
  of,
  size,
}: {
  readonly urls: readonly string[];
  readonly alts: readonly (string | null)[];
  readonly of: string;
  readonly size: number;
}) {
  if (urls.length === 0) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] }}>
      {urls.map((uri, index) => (
        <Image
          key={uri}
          source={{ uri }}
          accessible
          accessibilityRole="image"
          accessibilityLabel={alts[index] ?? `Foto ${String(index + 1)} de ${of}`}
          resizeMode="cover"
          style={{ width: size, height: size, borderRadius: theme.radius.md }}
        />
      ))}
    </View>
  );
}
