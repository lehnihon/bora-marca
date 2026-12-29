import { StyleSheet, View } from 'react-native';

import { theme } from '../lib/theme';
import { Icon } from './Icon';

/** Desenho das cinco estrelas; o texto que as explica fica com quem usa. */
export function StarRow({ value }: { readonly value: number }) {
  return (
    <View
      style={styles.row}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon
          key={star}
          name="star"
          size={16}
          color={star <= Math.round(value) ? theme.color.accent : theme.color.borderStrong}
        />
      ))}
    </View>
  );
}

export function Stars({ value }: { readonly value: number }) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${value.toLocaleString('pt-BR')} de 5 estrelas`}
      style={styles.self}
    >
      <StarRow value={value} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2 },
  self: { alignSelf: 'flex-start' },
});
