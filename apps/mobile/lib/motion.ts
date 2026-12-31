import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';

/**
 * Toca uma animação de 0 a 1 (o estado parado é o 1). Com movimento reduzido vai direto ao fim.
 * As fases ficam na interpolação de quem usa: atraso por timer de JS prende enquanto a tela monta.
 */
export function play(value: Animated.Value, duration: number): () => void {
  let active = true;
  let running: Animated.CompositeAnimation | undefined;
  value.setValue(0);
  void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
    if (!active) return;
    if (reduced) {
      value.setValue(1);
      return;
    }
    running = Animated.timing(value, {
      toValue: 1,
      duration,
      easing: (step) => step,
      useNativeDriver: true,
    });
    running.start();
  });
  return () => {
    active = false;
    running?.stop();
    value.setValue(1);
  };
}

/** Amassa e estica: o "pulo" do ícone da aba escolhida. */
export function squash(value: Animated.Value, range: readonly [number, number] = [0, 1]) {
  const [start, end] = range;
  const at = (part: number) => start + (end - start) * part;
  const inputRange = [start, at(0.25), at(0.55), at(0.8), end];
  return [
    { scaleX: value.interpolate({ inputRange, outputRange: [1, 1.25, 0.85, 1.06, 1] }) },
    { scaleY: value.interpolate({ inputRange, outputRange: [1, 0.7, 1.18, 0.95, 1] }) },
  ];
}

/** A linha tocada afunda um pouco, como um botão; com movimento reduzido fica parada. */
export function useSink() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduced(value);
    });
    return () => {
      active = false;
    };
  }, []);
  return reduced ? null : { transform: [{ scale: 0.97 }] };
}
