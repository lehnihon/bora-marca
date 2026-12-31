import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { text, theme } from '../lib/theme';
import { Button } from './Button';

/** Painel que sobe de baixo: o que não precisa ficar o tempo todo na tela. */
export function Sheet({
  title,
  onClose,
  children,
}: {
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        {/* Tocar fora fecha; o leitor de tela usa o botão. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
        <View
          style={[styles.panel, { paddingBottom: insets.bottom + theme.space[4] }]}
          accessibilityViewIsModal
        >
          <Text style={text.heading} accessibilityRole="header">
            {title}
          </Text>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={{ gap: theme.space[4] }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          <Button label="Fechar" variant="text" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  panel: {
    maxHeight: '85%',
    gap: theme.space[3],
    padding: theme.space[4],
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    backgroundColor: theme.color.raised,
  },
  scroll: { flexGrow: 0 },
});
