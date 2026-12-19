import { Tabs } from 'expo-router';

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
        tabBarActiveTintColor: theme.color.brandBlue,
        tabBarInactiveTintColor: theme.color.inkSecondary,
        tabBarLabelStyle: { fontFamily: fonts.bodySemibold, fontSize: 12 },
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
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? activeIcon : icon} size={24} color={String(color)} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
