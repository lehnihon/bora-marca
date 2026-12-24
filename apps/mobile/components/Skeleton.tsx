import { useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  StyleSheet,
  View,
  type DimensionValue,
  type ViewStyle,
} from 'react-native';

import { theme } from '../lib/theme';

/** O formato de cada tela enquanto carrega: os blocos ocupam o lugar do que vai aparecer. */
export type SkeletonShape =
  | 'cards'
  | 'rows'
  | 'menu'
  | 'form'
  | 'hours'
  | 'detail'
  | 'profile'
  | 'home'
  | 'today'
  | 'business'
  | 'agenda'
  | 'tiles'
  | 'chips'
  | 'plans'
  | 'points'
  | 'photos'
  | 'account';

function Bone({
  w = '100%',
  h = 14,
  r = theme.radius.sm,
  style,
}: {
  readonly w?: DimensionValue;
  readonly h?: number;
  readonly r?: number;
  readonly style?: ViewStyle;
}) {
  return <View style={[styles.bone, { width: w, height: h, borderRadius: r }, style]} />;
}

const times = (count: number) => Array.from({ length: count }, (_, index) => index);

const card = (key: number, children?: ReactNode) => (
  <View key={key} style={styles.card}>
    {children ?? (
      <>
        <Bone w="70%" h={16} />
        <Bone w="90%" />
        <Bone w="40%" h={12} />
      </>
    )}
  </View>
);

/** Linha com quadrado (avatar ou data) e duas linhas de texto. */
const row = (key: number) => (
  <View key={key} style={[styles.card, styles.line]}>
    <Bone w={48} h={48} r={theme.radius.md} />
    <View style={styles.grow}>
      <Bone w="65%" h={16} />
      <Bone w="45%" h={12} />
    </View>
  </View>
);

/** Lista agrupada de opções (menu). */
const menu = (count: number) => (
  <View style={styles.group}>
    {times(count).map((item) => (
      <View key={item} style={styles.option}>
        <Bone w={22} h={22} />
        <Bone w="55%" />
      </View>
    ))}
  </View>
);

const field = (key: number) => (
  <View key={key} style={styles.tight}>
    <Bone w="35%" />
    <Bone h={52} r={theme.radius.md} />
  </View>
);

const button = <Bone h={48} r={theme.radius.md} />;

const tiles = (count: number) => (
  <View style={styles.wrap}>
    {times(count).map((item) => (
      <Bone key={item} w="31%" h={84} r={theme.radius.lg} />
    ))}
  </View>
);

const shapes: Record<SkeletonShape, () => ReactNode> = {
  cards: () => times(3).map((item) => card(item)),
  rows: () => times(4).map(row),
  menu: () => menu(5),
  form: () => (
    <>
      {times(4).map(field)}
      {button}
    </>
  ),
  hours: () => (
    <>
      {times(7).map((item) => (
        <View key={item} style={styles.line}>
          <Bone w="30%" />
          <Bone w="28%" h={44} />
          <Bone w="28%" h={44} />
        </View>
      ))}
      {button}
    </>
  ),
  detail: () => (
    <>
      {card(
        0,
        times(4).map((item) => (
          <View key={item} style={styles.tight}>
            <Bone w="25%" h={12} />
            <Bone w="70%" />
          </View>
        )),
      )}
      {button}
      {button}
    </>
  ),
  profile: () => (
    <>
      <View style={styles.line}>
        <Bone w={72} h={72} r={theme.radius.lg} />
        <View style={styles.grow}>
          <Bone w="75%" h={20} />
          <Bone w="50%" />
        </View>
      </View>
      {button}
      <Bone w="35%" h={18} />
      {times(3).map((item) => card(item))}
    </>
  ),
  home: () => (
    <>
      <Bone w="35%" h={18} />
      <Bone w={56} h={56} r={theme.radius.lg} />
      <Bone w="35%" h={18} />
      <Bone h={130} r={theme.radius.lg} />
      <Bone w="35%" h={18} />
      {tiles(3)}
    </>
  ),
  today: () => (
    <>
      <Bone w="30%" h={20} />
      {times(2).map((item) => card(item))}
      <View style={styles.wrap}>
        {times(3).map((item) => (
          <Bone key={item} w="31%" h={72} r={theme.radius.lg} />
        ))}
      </View>
      {menu(3)}
    </>
  ),
  business: () => (
    <>
      <View style={styles.line}>
        <Bone w={48} h={48} r={theme.radius.md} />
        <Bone w="60%" h={18} />
      </View>
      {times(3).map((item) => (
        <View key={item} style={styles.between}>
          <Bone w="40%" />
          <Bone w={44} h={24} r={12} />
        </View>
      ))}
      {button}
      {menu(4)}
    </>
  ),
  agenda: () => (
    <>
      <Bone h={52} r={theme.radius.md} />
      <Bone w="60%" />
      {times(2).map(field)}
      {times(2).map(row)}
    </>
  ),
  tiles: () => (
    <>
      <Bone w="30%" h={12} />
      <Bone w="65%" h={18} />
      {tiles(6)}
    </>
  ),
  chips: () => (
    <View style={styles.wrap}>
      {times(8).map((item) => (
        <Bone key={item} w="23%" h={44} r={theme.radius.md} />
      ))}
    </View>
  ),
  plans: () =>
    times(2).map((item) =>
      card(
        item,
        <>
          <Bone w="50%" h={18} />
          <Bone w="35%" h={24} />
          <Bone w="85%" />
          {button}
        </>,
      ),
    ),
  points: () => (
    <>
      <Bone h={120} r={theme.radius.lg} />
      <Bone w="30%" h={18} />
      {times(3).map(row)}
    </>
  ),
  photos: () => (
    <>
      <Bone w="30%" h={18} />
      <Bone w={120} h={120} r={theme.radius.lg} />
      {button}
      <Bone w="30%" h={18} />
      <Bone h={180} r={theme.radius.lg} />
    </>
  ),
  account: () => (
    <>
      <View style={styles.wrap}>
        {times(3).map((item) => (
          <Bone key={item} w="31%" h={72} r={theme.radius.lg} />
        ))}
      </View>
      <Bone w="20%" h={18} />
      {menu(4)}
    </>
  ),
};

/** Blocos que pulsam devagar; ficam parados com redução de movimento. */
export function Skeleton({ shape = 'cards' }: { readonly shape?: SkeletonShape | undefined }) {
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (reduced || !active) return;
      const fade = (toValue: number) =>
        Animated.timing(opacity, { toValue, duration: 700, useNativeDriver: true });
      loop = Animated.loop(Animated.sequence([fade(0.45), fade(1)]));
      loop.start();
    });
    return () => {
      active = false;
      loop?.stop();
    };
  }, [opacity]);

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.stack, { opacity }]}>{shapes[shape]()}</Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: theme.space[3] },
  tight: { gap: theme.space[2] },
  grow: { flex: 1, gap: theme.space[2] },
  line: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  between: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.space[2] },
  bone: { backgroundColor: theme.color.subtle },
  card: {
    gap: theme.space[2],
    padding: theme.space[4],
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
  },
  group: {
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
  },
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space[3],
    paddingHorizontal: theme.space[4],
  },
});
