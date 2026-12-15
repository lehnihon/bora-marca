import { Tabs } from 'expo-router';

import { fonts, theme } from '../../lib/theme';

/** Navegação nativa por abas com os mesmos destinos do web: Início, Negócios e Conta. */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: theme.color.raised },
        headerTintColor: theme.color.ink,
        headerTitleStyle: { fontFamily: fonts.brandSemibold },
        tabBarActiveTintColor: theme.color.brandBlue,
        tabBarInactiveTintColor: theme.color.inkSecondary,
        tabBarLabelStyle: { fontFamily: fonts.bodySemibold, fontSize: 12 },
        tabBarStyle: {
          backgroundColor: theme.color.raised,
          borderTopColor: theme.color.borderSubtle,
        },
        tabBarIcon: () => null,
        tabBarIconStyle: { display: 'none' },
        sceneStyle: { backgroundColor: theme.color.canvas },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Início', tabBarAccessibilityLabel: 'Início' }} />
      <Tabs.Screen
        name="business"
        options={{ title: 'Negócios', tabBarAccessibilityLabel: 'Negócios' }}
      />
      <Tabs.Screen name="account" options={{ title: 'Conta', tabBarAccessibilityLabel: 'Conta' }} />
    </Tabs>
  );
}
