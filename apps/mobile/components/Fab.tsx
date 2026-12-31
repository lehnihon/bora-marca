import { Pressable, StyleSheet } from 'react-native';

import { theme } from '../lib/theme';
import { Icon } from './Icon';

/** Ação de adicionar de uma listagem, no canto inferior direito (`Screen floating`). */
export function Fab({ label, onPress }: { readonly label: string; readonly onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.button}
      onPress={onPress}
    >
      <Icon name="add" size={30} color={theme.color.inverse} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.color.action,
    elevation: 4,
    shadowColor: theme.color.ink,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
});
