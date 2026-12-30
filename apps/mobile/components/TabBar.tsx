import type { TabIconName } from '@bora-marca/brand';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TAB_BAR, useTabBarHidden } from '../lib/tab-bar';
import { fonts, theme } from '../lib/theme';
import { MainTabIcon } from './MainTabIcon';
import { TabBarIcon } from './TabBarIcon';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

export interface TabItem {
  /** Nome da rota. */
  readonly name: string;
  readonly title: string;
  readonly icon: TabIconName;
  /** O botão da marca, no centro e sem nome visível. */
  readonly main?: boolean;
}

/**
 * Barra flutuante das abas. Fica por cima da tela, transparente fora do cartão, e reserva no próprio
 * quadro a metade do botão central: no Android, o que passa da borda do pai não recebe toque.
 */
export function TabBar({
  state,
  emitter,
  navigateToTab,
  insets,
  items,
}: TabBarProps & { readonly items: readonly TabItem[] }) {
  const hidden = useTabBarHidden();
  if (hidden) return null;
  return (
    <View pointerEvents="box-none" style={[styles.frame, { bottom: insets.bottom + TAB_BAR.gap }]}>
      <View style={styles.card} />
      {state.routes.map((route, index) => {
        const item = items.find(({ name }) => name === route.name);
        if (!item) return null;
        const focused = state.index === index;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={item.title}
            accessibilityState={{ selected: focused }}
            style={item.main ? styles.main : styles.tab}
            onPress={() => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
          >
            {item.main ? (
              <MainTabIcon focused={focused} />
            ) : (
              <>
                <TabBarIcon name={item.icon} active={focused} />
                {/* Cinco abas não cabem com a fonte muito ampliada: o rótulo cresce até 20%. */}
                <Text
                  maxFontSizeMultiplier={1.2}
                  numberOfLines={1}
                  style={[styles.label, focused && styles.labelActive]}
                >
                  {item.title}
                </Text>
              </>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'absolute',
    left: TAB_BAR.side,
    right: TAB_BAR.side,
    height: TAB_BAR.height + TAB_BAR.overhang,
    flexDirection: 'row',
    paddingHorizontal: theme.space[1],
  },
  card: {
    position: 'absolute',
    top: TAB_BAR.overhang,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    backgroundColor: theme.color.raised,
    boxShadow: '0 6px 18px rgba(30, 42, 90, 0.14)',
  },
  tab: {
    flex: 1,
    marginTop: TAB_BAR.overhang,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  main: { flex: 1, alignItems: 'center', height: TAB_BAR.overhang * 2 },
  label: { fontFamily: fonts.bodySemibold, fontSize: 12, color: theme.color.inkSecondary },
  labelActive: { color: theme.color.brandPrimary },
});
