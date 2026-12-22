import { Tabs } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Icon, type IconName } from '../../components/Icon';
import { fonts, theme } from '../../lib/theme';

const TABS: readonly (readonly [string, string, IconName, IconName])[] = [
  ['index', 'Início', 'home-outline', 'home'],
  ['search', 'Buscar', 'search-outline', 'search'],
  ['appointments', 'Agenda', 'calendar-outline', 'calendar'],
  ['orders', 'Pedidos', 'bag-handle-outline', 'bag-handle'],
  ['account', 'Conta', 'person-circle-outline', 'person-circle'],
];

/** Navegação nativa por abas, com ícone e nome. */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.color.canvas },
        headerShadowVisible: false,
        headerTintColor: theme.color.ink,
        headerTitleStyle: { fontFamily: fonts.brandSemibold },
        tabBarActiveTintColor: theme.color.brandPrimary,
        tabBarInactiveTintColor: theme.color.inkSecondary,
        tabBarStyle: {
          backgroundColor: theme.color.raised,
          borderTopColor: theme.color.borderSubtle,
        },
        sceneStyle: { backgroundColor: theme.color.canvas },
      }}
    >
      {TABS.map(([name, title, icon, activeIcon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarAccessibilityLabel: title,
            // Cinco abas não cabem com a fonte muito ampliada: o rótulo cresce até 20%.
            tabBarLabel: ({ color }) => (
              <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.label, { color }]}>
                {title}
              </Text>
            ),
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? activeIcon : icon} size={24} color={String(color)} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({ label: { fontFamily: fonts.bodySemibold, fontSize: 12 } });
