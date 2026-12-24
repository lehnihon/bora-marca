import { useEffect, useRef, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { toast } from '../lib/toast';
import { fonts, text, theme } from '../lib/theme';
import { Icon } from './Icon';

/** Avisos rápidos no topo da tela; tocar no aviso fecha. */
export function Toaster() {
  const items = useSyncExternalStore(toast.subscribe, toast.snapshot, toast.snapshot);
  const { top } = useSafeAreaInsets();
  const announced = useRef(0);

  useEffect(() => {
    for (const item of items) {
      if (item.id <= announced.current) continue;
      announced.current = item.id;
      AccessibilityInfo.announceForAccessibility(
        `${item.tone === 'error' ? 'Erro' : 'Sucesso'}: ${item.message}`,
      );
    }
  }, [items]);

  return (
    <View pointerEvents="box-none" style={[styles.stack, { top: top + theme.space[2] }]}>
      {items.map((item) => {
        const error = item.tone === 'error';
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityHint="Fecha o aviso"
            onPress={() => {
              toast.dismiss(item.id);
            }}
            style={[styles.toast, error ? styles.error : styles.success]}
          >
            <Icon
              name={error ? 'alert-circle-outline' : 'checkmark-circle-outline'}
              color={error ? theme.color.error : theme.color.success}
            />
            <Text style={styles.message}>{item.message}</Text>
            <Icon name="close" size={18} color={theme.color.ink} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    position: 'absolute',
    left: theme.space[4],
    right: theme.space[4],
    gap: theme.space[2],
  },
  toast: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    padding: theme.space[3],
    borderRadius: theme.radius.md,
    borderWidth: 1,
    elevation: 4,
  },
  success: { backgroundColor: theme.color.successSurface, borderColor: theme.color.success },
  error: { backgroundColor: theme.color.errorSurface, borderColor: theme.color.error },
  message: { ...text.label, flex: 1, fontFamily: fonts.bodySemibold },
});
