import { type ComponentRef, type ReactNode, useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TAB_BAR, useTabBarSpace } from '../lib/tab-bar';
import { theme } from '../lib/theme';
import { ScrollContext } from './scroll-context';

/** Espaço deixado acima do campo revelado, para o toast não cobri-lo. */
const TOAST_CLEARANCE = 96;

/** Tela rolável com área segura e teclado; em tablet limita a medida de leitura. */
export function Screen({
  children,
  footer,
  floating,
}: {
  readonly children: ReactNode;
  /** Fica parado embaixo enquanto o conteúdo rola. */
  readonly footer?: ReactNode;
  /** Ação principal parada no canto inferior direito, sobre o conteúdo. */
  readonly floating?: ReactNode;
}) {
  // Nas abas a tela vai até o fim, atrás da barra: a área segura já está na conta dela.
  const bar = useTabBarSpace();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const reveal = useCallback((target: ComponentRef<typeof View>) => {
    const inner = scroll.current?.getInnerViewRef();
    if (!inner) return;
    target.measureLayout(inner, (_x, y) => {
      scroll.current?.scrollTo({ y: Math.max(0, y - TOAST_CLEARANCE), animated: false });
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
    <SafeAreaView style={styles.safe} edges={bar ? ['left', 'right'] : ['left', 'right', 'bottom']}>
      <View ref={frame} style={styles.safe} collapsable={false} onLayout={measureTop}>
        {/* No Android de ponta a ponta a janela não encolhe com o teclado: o recuo vale nos dois sistemas. */}
        <KeyboardAvoidingView style={styles.safe} behavior="padding" keyboardVerticalOffset={top}>
          <ScrollView
            ref={scroll}
            contentContainerStyle={[
              styles.content,
              floating ? styles.clearance : null,
              // Fim da rolagem acima da barra e da metade do botão central.
              bar
                ? { paddingBottom: bar + TAB_BAR.overhang + (floating ? 88 : theme.space[4]) }
                : null,
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <ScrollContext.Provider value={reveal}>{children}</ScrollContext.Provider>
          </ScrollView>
          {footer ? (
            <View style={[styles.footer, bar ? { marginBottom: bar + TAB_BAR.overhang } : null]}>
              {footer}
            </View>
          ) : null}
          {floating ? (
            <View style={[styles.floating, bar ? { bottom: bar + theme.space[4] } : null]}>
              {floating}
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.color.canvas },
  footer: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: theme.space[3] },
  floating: { position: 'absolute', right: theme.space[4], bottom: theme.space[6] },
  clearance: { paddingBottom: 112 },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: theme.space[5],
    padding: theme.space[4],
    paddingBottom: theme.space[12],
  },
});
