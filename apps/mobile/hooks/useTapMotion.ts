import { useLayoutEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';

import { play } from '../lib/motion';

/** Toca quando a aba passa a ser a atual; abrir o app não anima. */
export function useTapMotion(active: boolean, duration: number): Animated.Value {
  const [value] = useState(() => new Animated.Value(1));
  const was = useRef(active);
  useLayoutEffect(() => {
    const before = was.current;
    was.current = active;
    if (!active || before) return;
    return play(value, duration);
  }, [active, duration, value]);
  return value;
}
