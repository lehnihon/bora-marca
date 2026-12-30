import { useFocusEffect } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';

import { refreshUnread, useRinging, useUnreadCount } from '../lib/alerts';
import { authClient } from '../lib/auth/client';
import { play } from '../lib/motion';
import { fonts, theme } from '../lib/theme';
import { Icon } from './Icon';
import { useRouter } from '../lib/router';

/** Sino de alertas com o número de não lidos; só aparece com sessão. */
export function AlertBell({ color = theme.color.brandPrimary }: { readonly color?: string }) {
  const session = authClient.useSession();
  return session.data ? <Bell color={color} /> : null;
}

function Bell({ color }: { readonly color: string }) {
  const router = useRouter();
  const count = useUnreadCount(true);
  const ringing = useRinging();
  const [swing] = useState(() => new Animated.Value(1));
  const [pop] = useState(() => new Animated.Value(1));
  useLayoutEffect(() => {
    if (!ringing) return;
    const stopSwing = play(swing, 1000);
    const stopPop = play(pop, 950);
    return () => {
      stopSwing();
      stopPop();
    };
  }, [ringing, swing, pop]);
  useFocusEffect(
    useCallback(() => {
      void refreshUnread();
    }, []),
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `Alertas, ${String(count)} não lidos` : 'Alertas'}
      onPress={() => {
        router.push('/notifications');
      }}
      style={styles.button}
    >
      <Animated.View
        style={{
          transformOrigin: '50% 8%',
          transform: [
            {
              rotate: swing.interpolate({
                inputRange: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1],
                outputRange: ['0deg', '18deg', '-15deg', '11deg', '-7deg', '3deg', '0deg'],
              }),
            },
          ],
        }}
      >
        <Icon name="notifications-outline" size={26} color={color} />
      </Animated.View>
      {count > 0 ? (
        <Animated.View
          style={[
            styles.badge,
            {
              transform: [
                {
                  // Estoura depois de o sino começar a balançar.
                  scale: pop.interpolate({
                    inputRange: [0, 0.47, 0.75, 0.88, 1],
                    outputRange: [0, 0, 1.3, 0.9, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Text maxFontSizeMultiplier={1.2} style={styles.count}>
            {count > 99 ? '99+' : String(count)}
          </Text>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: theme.color.accent,
  },
  count: { fontFamily: fonts.bodySemibold, fontSize: 12, color: theme.color.ink },
});
