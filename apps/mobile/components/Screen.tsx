import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '../lib/theme';

/** Tela rolável com área segura e teclado; em tablet limita a medida de leitura. */
export function Screen({ children }: { readonly children: ReactNode }) {
  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right', 'bottom']}>
      {/* No Android de ponta a ponta a janela não encolhe com o teclado: o recuo vale nos dois sistemas. */}
      <KeyboardAvoidingView style={styles.safe} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.color.canvas },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: theme.space[6],
    padding: theme.space[5],
    paddingBottom: theme.space[12],
  },
});
