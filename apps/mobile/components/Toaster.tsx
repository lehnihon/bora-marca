import { useEffect, useRef, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { toast } from '../lib/toast';
import { fonts, text, theme } from '../lib/theme';
import { Icon } from './Icon';

const TONES = {
  error: { label: 'Erro', icon: 'alert-circle-outline', color: theme.color.error },
  success: { label: 'Sucesso', icon: 'checkmark-circle-outline', color: theme.color.success },
  info: { label: 'Aviso', icon: 'location-outline', color: theme.color.info },
} as const;

/** Avisos rápidos no topo da tela; tocar no aviso fecha. */
export function Toaster({ announce = true }: { readonly announce?: boolean }) {
  const items = useSyncExternalStore(toast.subscribe, toast.snapshot, toast.snapshot);
  const { top } = useSafeAreaInsets();
  const announced = useRef(0);

  useEffect(() => {
    for (const item of items) {
      if (item.id <= announced.current) continue;
      announced.current = item.id;
      if (!announce) continue;
      AccessibilityInfo.announceForAccessibility(`${TONES[item.tone].label}: ${item.message}`);
    }
  }, [items, announce]);

  return (
    <View pointerEvents="box-none" style={[styles.stack, { top: top + theme.space[2] }]}>
      {items.map((item) => {
        const tone = TONES[item.tone];
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityHint="Fecha o aviso"
            onPress={() => {
              toast.dismiss(item.id);
            }}
            style={[styles.toast, styles[item.tone]]}
          >
            <Icon name={tone.icon} color={tone.color} />
            <Text style={styles.message}>{item.message}</Text>
            {item.action ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  toast.dismiss(item.id);
                  item.action?.run();
                }}
                style={styles.action}
              >
                <Text style={styles.actionText}>{item.action.label}</Text>
              </Pressable>
            ) : null}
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
  info: { backgroundColor: theme.color.infoSurface, borderColor: theme.color.info },
  action: { minHeight: 48, justifyContent: 'center', paddingHorizontal: theme.space[2] },
  actionText: { fontFamily: fonts.bodySemibold, color: theme.color.brandPrimary },
  message: { ...text.label, flex: 1, fontFamily: fonts.bodySemibold },
});
