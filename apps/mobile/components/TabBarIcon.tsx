import { type TabIconName, tabIconPaths } from '@bora-marca/brand';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTapMotion } from '../hooks/useTapMotion';
import { squash } from '../lib/motion';
import { theme } from '../lib/theme';

/** A bola começa 150ms depois do ícone e termina junto, aos 550ms. */
const DURATION = 550;

/** Ícone de aba, decorativo. A aba aberta ganha o círculo âmbar atrás do desenho. */
export function TabBarIcon({
  name,
  active,
}: {
  readonly name: TabIconName;
  readonly active: boolean;
}) {
  const motion = useTapMotion(active, DURATION);
  const [outline, detail] = tabIconPaths[name];
  const stroke = {
    fill: 'none',
    stroke: active ? theme.color.brandPrimary : theme.color.inkSecondary,
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  return (
    <View style={styles.box}>
      {active ? (
        <Animated.View
          style={[
            styles.ball,
            {
              transform: [
                {
                  scale: motion.interpolate({
                    inputRange: [0, 0.27, 0.75, 0.9, 1],
                    outputRange: [0, 0, 1.2, 0.95, 1],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
      <Animated.View style={[styles.icon, { transform: squash(motion, [0, 0.9]) }]}>
        <Svg width={26} height={26} viewBox="-1 -1 26 26">
          <Path d={outline} {...stroke} />
          <Path d={detail} {...stroke} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 26, height: 26 },
  ball: {
    position: 'absolute',
    left: 8.5,
    top: 7.5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.color.accent,
  },
  icon: { transformOrigin: '50% 100%' },
});
