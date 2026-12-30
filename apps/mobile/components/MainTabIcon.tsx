import { Animated, StyleSheet, View } from 'react-native';

import { useTapMotion } from '../hooks/useTapMotion';
import { squash } from '../lib/motion';
import { theme } from '../lib/theme';
import { Icon } from './Icon';

const DOT = 7;
/** Posições da grade 3×3; no meio da direita entra o check. */
const DOTS = [0, 1, 2, 3, 4, 6, 7, 8] as const;

/**
 * Ação principal das abas: os pontos da marca num botão âmbar, sem rótulo visível (o nome vai na
 * aba). Na própria rota ele cresce um pouco e ganha um anel azul.
 */
export function MainTabIcon({ focused }: { readonly focused: boolean }) {
  const motion = useTapMotion(focused, 500);
  return (
    <Animated.View style={[styles.squash, { transform: squash(motion) }]}>
      <View style={[styles.circle, focused && styles.circleActive]}>
        <View style={styles.grid}>
          {DOTS.map((slot) => (
            <View
              key={slot}
              style={[styles.dot, { left: (slot % 3) * 11, top: Math.floor(slot / 3) * 11 }]}
            />
          ))}
          <View style={styles.check}>
            <Icon name="checkmark" size={11} color={theme.color.brandPrimary} />
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  squash: { transformOrigin: '50% 100%' },
  circle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 4,
    borderColor: theme.color.raised,
    backgroundColor: theme.color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleActive: { borderColor: theme.color.brandPrimary, transform: [{ scale: 1.1 }] },
  grid: { width: DOT + 22, height: DOT + 22 },
  dot: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: theme.color.brandPrimary,
  },
  check: {
    position: 'absolute',
    left: 18,
    top: 7,
    width: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.color.raised,
  },
});
