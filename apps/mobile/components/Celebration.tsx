import { color, markGrid } from '@bora-marca/brand';
import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { celebration, type Celebration as Current } from '../lib/celebration';
import { fonts, theme } from '../lib/theme';

const SUBTITLE = {
  appointment: 'Está na sua Agenda. Veja os detalhes e compartilhe no WhatsApp.',
  order: 'Seu pedido está na Agenda. Veja os detalhes.',
} as const;

const HOLD_MS = 1400;
/** Sem animação, o quadro final fica o mesmo tempo que a comemoração inteira. */
const STILL_MS = 5000;

/** Espalhamento fixo por posição: o desenho é o mesmo a cada render. */
function scatter(index: number, salt: number): number {
  const value = Math.sin((index + 1) * salt) * 10_000;
  return value - Math.floor(value);
}

const PITCH = 44;
const DOT = 28;
const CHOSEN = 44;
const MARK_SIZE = PITCH * (markGrid.columns - 1) + DOT;

const DOTS = Array.from({ length: markGrid.columns * markGrid.rows }, (_, index) => ({
  x: (index % markGrid.columns) * PITCH,
  y: Math.floor(index / markGrid.columns) * PITCH,
  chosen: index === markGrid.chosen,
}));

const CONFETTI_COLORS = [
  color.brand.accent,
  color.surface.raised,
  color.level.diamond.background,
  color.state.warning.background,
] as const;

const CONFETTI = Array.from({ length: 48 }, (_, index) => ({
  left: scatter(index, 12.9898),
  start: scatter(index, 78.233) * 0.35,
  spin: Math.round(scatter(index, 4.1414) * 1000 - 500),
  square: index % 3 === 0,
  color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
}));

// Curvas próprias: voo desacelera, confete acelera.
const EASE_OUT = (step: number) => 1 - (1 - step) ** 3;
const EASE_IN = (step: number) => step * step;

function timing(
  value: Animated.Value,
  duration: number,
  delay: number,
  easing: (value: number) => number = (step) => step,
) {
  // O atraso entra na curva: o `delay` do Animated é um timer de JS, que fica preso
  // enquanto a tela de detalhes monta e faria as fases dispararem juntas.
  const total = delay + duration;
  return Animated.timing(value, {
    toValue: 1,
    duration: total,
    easing: (step) => easing(Math.max(0, step * total - delay) / duration),
    useNativeDriver: true,
  });
}

function Overlay({ current }: { readonly current: Current }) {
  const { width, height } = useWindowDimensions();
  const [fade] = useState(() => new Animated.Value(0));
  const [flights] = useState(() => DOTS.map(() => new Animated.Value(0)));
  const [pop] = useState(() => new Animated.Value(0));
  const [title] = useState(() => new Animated.Value(0));
  const [fall] = useState(() => new Animated.Value(0));
  const [caption] = useState(() => new Animated.Value(0));
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.announceForAccessibility(`Marcou! ${SUBTITLE[current.kind]}`);
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!active) return;
      if (reduced) {
        // Mostra o quadro final, sem voo nem confete.
        for (const value of [fade, ...flights, pop, title, caption]) value.setValue(1);
        timer = setTimeout(celebration.dismiss, STILL_MS);
        return;
      }
      setMoving(true);
      running = Animated.parallel([
        timing(fade, 250, 0),
        ...flights.map((value, index) => timing(value, 700, index * 50, EASE_OUT)),
        timing(pop, 400, 800, EASE_OUT),
        timing(title, 450, 350),
        timing(caption, 450, 550),
        timing(fall, 2600, 950, EASE_IN),
      ]);
      // A contagem para fechar só começa depois que o último quadro apareceu.
      running.start(({ finished }) => {
        if (finished) timer = setTimeout(celebration.dismiss, HOLD_MS);
      });
    });
    return () => {
      active = false;
      running?.stop();
      clearTimeout(timer);
    };
  }, [current, fade, flights, pop, title, caption, fall]);

  return (
    <Animated.View
      accessibilityViewIsModal
      testID="celebration"
      style={[styles.fill, { opacity: fade }]}
    >
      <Pressable accessible={false} onPress={celebration.dismiss} style={styles.content}>
        {moving ? (
          <View pointerEvents="none" style={styles.confetti} testID="celebration-confetti">
            {CONFETTI.map((piece) => (
              <Animated.View
                key={piece.left}
                style={{
                  position: 'absolute',
                  top: -20,
                  left: piece.left * width,
                  width: piece.square ? 9 : 6,
                  height: piece.square ? 9 : 12,
                  borderRadius: piece.square ? 9 : 1,
                  backgroundColor: piece.color,
                  transform: [
                    {
                      translateY: fall.interpolate({
                        inputRange: [piece.start, 1],
                        outputRange: [0, height + 40],
                        extrapolate: 'clamp',
                      }),
                    },
                    {
                      rotate: fall.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', `${String(piece.spin)}deg`],
                      }),
                    },
                  ],
                }}
              />
            ))}
          </View>
        ) : null}
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ width: MARK_SIZE, height: MARK_SIZE }}
        >
          {DOTS.map((dot, index) => {
            const flight = flights[index];
            if (!flight) return null;
            if (dot.chosen) {
              const inset = (DOT - CHOSEN) / 2;
              return (
                <Animated.View
                  key={index}
                  style={[
                    styles.chosen,
                    {
                      left: dot.x + inset,
                      top: dot.y + inset,
                      opacity: pop,
                      transform: [
                        { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) },
                      ],
                    },
                  ]}
                >
                  <Svg width={CHOSEN} height={CHOSEN} viewBox="-14 -14 28 28">
                    <Path
                      d="M-6 0l4 4 8-8"
                      fill="none"
                      stroke={color.brand.primary}
                      strokeWidth={3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </Animated.View>
              );
            }
            const from = (distance: number) =>
              flight.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
            return (
              <Animated.View
                key={index}
                style={[
                  styles.dot,
                  {
                    left: dot.x,
                    top: dot.y,
                    opacity: flight,
                    transform: [
                      { translateX: from(scatter(index, 12.9898) * width - width / 2) },
                      { translateY: from(scatter(index, 78.233) * height - height / 2) },
                    ],
                  },
                ]}
              />
            );
          })}
        </View>
        <Animated.Text
          accessibilityRole="header"
          style={[
            styles.title,
            {
              opacity: title,
              transform: [
                { translateY: title.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
              ],
            },
          ]}
        >
          Marcou!
        </Animated.Text>
        <Animated.Text style={[styles.subtitle, { opacity: caption }]}>
          {SUBTITLE[current.kind]}
        </Animated.Text>
      </Pressable>
    </Animated.View>
  );
}

export function Celebration() {
  const current = useSyncExternalStore(
    celebration.subscribe,
    celebration.snapshot,
    celebration.snapshot,
  );
  if (!current) return null;
  return (
    <Modal
      transparent
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={celebration.dismiss}
    >
      <Overlay key={current.id} current={current} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: `${color.brand.primary}F2` },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space[6],
    paddingHorizontal: theme.space[8],
  },
  confetti: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' },
  dot: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    borderRadius: theme.radius.full,
    backgroundColor: color.brand.accent,
  },
  chosen: {
    position: 'absolute',
    width: CHOSEN,
    height: CHOSEN,
    borderRadius: theme.radius.full,
    backgroundColor: color.surface.raised,
  },
  title: { fontFamily: fonts.brandBold, fontSize: 40, lineHeight: 48, color: color.text.inverse },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    color: color.text.inverse,
  },
});
