import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../lib/theme';
import { Button } from './Button';
import { Icon } from './Icon';

/** Ícone "Sobre esta tela": a explicação abre num modal, fora do caminho do conteúdo. */
export function InfoModal({ title, info }: { readonly title: string; readonly info: string }) {
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
  };
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sobre esta tela"
        onPress={() => {
          setOpen(true);
        }}
        style={styles.button}
      >
        <Icon name="information-circle-outline" size={24} color={theme.color.brandPrimary} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          {/* Tocar fora fecha; o leitor de tela usa o botão. */}
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
          <View style={styles.card} accessibilityViewIsModal>
            <Text style={text.heading} accessibilityRole="header">
              {title}
            </Text>
            <ScrollView style={styles.scroll}>
              <Text style={text.body}>{info}</Text>
            </ScrollView>
            <Button label="Entendi" onPress={close} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.space[5],
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  card: {
    maxHeight: '80%',
    gap: theme.space[4],
    padding: theme.space[5],
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.raised,
  },
  scroll: { flexGrow: 0 },
});
