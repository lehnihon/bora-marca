import { useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

import { theme } from '../lib/theme';

const SPREAD = 10;

/** O anel que sai do botão tocado e some (DESIGN_SYSTEM §3.5). Não toca com movimento reduzido. */
export function useRing(color: string) {
  // Parado é o fim: anel aberto e transparente.
  const [value] = useState(() => new Animated.Value(1));
  function fire() {
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (reduced) return;
      value.setValue(0);
      Animated.timing(value, { toValue: 1, duration: 500, useNativeDriver: false }).start();
    });
  }
  const out = value.interpolate({ inputRange: [0, 1], outputRange: [0, -SPREAD] });
  const ring = (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: out,
        left: out,
        right: out,
        bottom: out,
        borderRadius: theme.radius.md + SPREAD,
        borderWidth: 3,
        borderColor: color,
        opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
      }}
    />
  );
  return { ring, fire };
}
