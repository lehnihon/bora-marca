import { type ComponentRef, type ReactNode, useCallback, useRef } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, type View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '../lib/theme';
import { ScrollContext } from './scroll-context';

/** Tela rolável com área segura e teclado; em tablet limita a medida de leitura. */
export function Screen({ children }: { readonly children: ReactNode }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const reveal = useCallback((target: ComponentRef<typeof View>) => {
    const inner = scroll.current?.getInnerViewRef();
    if (!inner) return;
    target.measureLayout(inner, (_x, y) => {
      scroll.current?.scrollTo({ y: Math.max(0, y - theme.space[4]), animated: false });
    });
  }, []);
  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right', 'bottom']}>
      {/* No Android de ponta a ponta a janela não encolhe com o teclado: o recuo vale nos dois sistemas. */}
      <KeyboardAvoidingView style={styles.safe} behavior="padding">
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <ScrollContext.Provider value={reveal}>{children}</ScrollContext.Provider>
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
    gap: theme.space[5],
    padding: theme.space[4],
    paddingBottom: theme.space[12],
  },
});
