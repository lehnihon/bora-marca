import { Redirect, Tabs } from 'expo-router';

import { Icon, type IconName } from '../../components/Icon';
import { MainTabIcon, TabLabel } from '../../components/MainTabIcon';
import { TopInset } from '../../components/TopInset';
import { useAccountType } from '../../hooks/useAccountType';
import { tabScreenOptions } from '../../lib/tab-options';
import { theme } from '../../lib/theme';
import { LoadingScreen } from '../../screens/LoadingScreen';

const TABS: readonly (readonly [string, string, IconName, IconName])[] = [
  ['index', 'Início', 'home-outline', 'home'],
  ['requests', 'Propostas', 'chatbubbles-outline', 'chatbubbles'],
  ['book', 'Marcar', 'add', 'add'],
  ['appointments', 'Agenda', 'calendar-outline', 'calendar'],
  ['account', 'Conta', 'person-circle-outline', 'person-circle'],
];

/** Navegação nativa por abas, com ícone e nome. */
export default function TabsLayout() {
  const type = useAccountType();
  if (type === 'loading') return <LoadingScreen label="Carregando…" />;
  if (type === 'professional') return <Redirect href="/pro" />;
  return (
    <Tabs screenOptions={{ ...tabScreenOptions, header: () => <TopInset /> }}>
      {TABS.map(([name, title, icon, activeIcon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            // No Início e na Conta o azul vai até o topo da tela.
            header: () => (
              <TopInset
                {...(name === 'index' || name === 'account'
                  ? { color: theme.color.brandPrimary }
                  : {})}
              />
            ),
            title,
            tabBarAccessibilityLabel: title,
            tabBarLabel: ({ color }) => <TabLabel title={title} color={color} />,
            tabBarIcon: ({ color, focused }) =>
              name === 'book' ? (
                <MainTabIcon focused={focused} />
              ) : (
                <Icon name={focused ? activeIcon : icon} size={24} color={String(color)} />
              ),
          }}
        />
      ))}
    </Tabs>
  );
}
