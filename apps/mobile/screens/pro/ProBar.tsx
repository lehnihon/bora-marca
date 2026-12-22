import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { routes } from '../../lib/navigation';
import { text, theme } from '../../lib/theme';

/** Em qual negócio se está e a volta para o modo cliente. */
export function ProBar({ name }: { readonly name: string }) {
  const router = useRouter();
  return (
    <View style={styles.bar}>
      <View style={styles.identity}>
        <Avatar name={name} size={44} />
        <View style={styles.name}>
          <Text style={text.heading}>{name}</Text>
          <Text style={text.small}>Modo profissional</Text>
        </View>
      </View>
      <Button
        label="Usar como cliente"
        variant="secondary"
        onPress={() => {
          router.dismissTo(routes.account);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { gap: theme.space[3] },
  identity: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  name: { flex: 1 },
});
