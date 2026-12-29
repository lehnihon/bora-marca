import { type ComponentRef, type ReactNode, useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '../lib/theme';
import { ScrollContext } from './scroll-context';

/** Tela rolável com área segura e teclado; em tablet limita a medida de leitura. */
export function Screen({
  children,
  footer,
}: {
  readonly children: ReactNode;
  /** Fica parado embaixo enquanto o conteúdo rola. */
  readonly footer?: ReactNode;
}) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const reveal = useCallback((target: ComponentRef<typeof View>) => {
    const inner = scroll.current?.getInnerViewRef();
    if (!inner) return;
    target.measureLayout(inner, (_x, y) => {
      scroll.current?.scrollTo({ y: Math.max(0, y - theme.space[4]), animated: false });
    });
  }, []);
  // O KeyboardAvoidingView mede em relação ao pai: sem somar a posição na janela (cabeçalho), o
  // recuo fica curto e o teclado cobre o campo em foco.
  const frame = useRef<ComponentRef<typeof View>>(null);
  const [top, setTop] = useState(0);
  const measureTop = useCallback(() => {
    frame.current?.measureInWindow((_x, y) => {
      setTop(y);
    });
  }, []);
  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right', 'bottom']}>
      <View ref={frame} style={styles.safe} collapsable={false} onLayout={measureTop}>
        {/* No Android de ponta a ponta a janela não encolhe com o teclado: o recuo vale nos dois sistemas. */}
        <KeyboardAvoidingView style={styles.safe} behavior="padding" keyboardVerticalOffset={top}>
          <ScrollView
            ref={scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <ScrollContext.Provider value={reveal}>{children}</ScrollContext.Provider>
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.color.canvas },
  footer: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: theme.space[3] },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: theme.space[5],
    padding: theme.space[4],
    paddingBottom: theme.space[12],
  },
});
