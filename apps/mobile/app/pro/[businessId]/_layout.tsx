import { Tabs, useLocalSearchParams } from 'expo-router';

import { Icon, type IconName } from '../../../components/Icon';
import { MainTabIcon, TabLabel } from '../../../components/MainTabIcon';
import { RequireSession } from '../../../components/RequireSession';
import { TopInset } from '../../../components/TopInset';
import { routes } from '../../../lib/navigation';
import { ProBusinessContext } from '../../../lib/pro-business';
import { tabScreenOptions } from '../../../lib/tab-options';
import { theme } from '../../../lib/theme';

const TABS: readonly (readonly [string, string, IconName, IconName])[] = [
  ['index', 'Hoje', 'sunny-outline', 'sunny'],
  ['proposals', 'Propostas', 'chatbubbles-outline', 'chatbubbles'],
  ['agenda', 'Agenda', 'calendar', 'calendar'],
  ['catalog', 'Catálogo', 'pricetag-outline', 'pricetag'],
  ['business', 'Negócio', 'storefront-outline', 'storefront'],
];

/** Modo profissional: as abas de quem atende, para um negócio. */
export default function ProfessionalLayout() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <ProBusinessContext value={businessId}>
        <Tabs screenOptions={{ ...tabScreenOptions, header: () => <TopInset /> }}>
          {TABS.map(([name, title, icon, activeIcon]) => (
            <Tabs.Screen
              key={name}
              name={name}
              options={{
                // No Hoje o azul vai até o topo.
                ...(name === 'index'
                  ? { header: () => <TopInset color={theme.color.brandPrimary} /> }
                  : {}),
                title,
                tabBarAccessibilityLabel: title,
                tabBarLabel: ({ color }) => <TabLabel title={title} color={color} />,
                tabBarIcon: ({ color, focused }) =>
                  name === 'agenda' ? (
                    <MainTabIcon icon="calendar" focused={focused} />
                  ) : (
                    <Icon name={focused ? activeIcon : icon} size={24} color={String(color)} />
                  ),
              }}
            />
          ))}
        </Tabs>
      </ProBusinessContext>
    </RequireSession>
  );
}
