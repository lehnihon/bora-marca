import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { refreshUnread, useUnreadCount } from '../lib/alerts';
import { authClient } from '../lib/auth/client';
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
      <Icon name="notifications-outline" size={26} color={color} />
      {count > 0 ? (
        <View style={styles.badge}>
          <Text maxFontSizeMultiplier={1.2} style={styles.count}>
            {count > 99 ? '99+' : String(count)}
          </Text>
        </View>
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
