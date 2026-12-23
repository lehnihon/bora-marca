import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { text, theme } from '../../lib/theme';

/** Em qual negócio se está. */
export function ProBar({
  name,
  inverse = false,
}: {
  readonly name: string;
  /** Sobre o bloco azul. */
  readonly inverse?: boolean;
}) {
  return (
    <View style={styles.identity}>
      <Avatar name={name} size={44} />
      <View style={styles.name}>
        <Text style={[text.heading, inverse && { color: theme.color.inverse }]}>{name}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  name: { flex: 1 },
});
