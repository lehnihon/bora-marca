import { Tabs, useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../../components/RequireSession';
import { TabBar, type TabItem } from '../../../components/TabBar';
import { TopInset } from '../../../components/TopInset';
import { routes } from '../../../lib/navigation';
import { ProBusinessContext } from '../../../lib/pro-business';
import { InTabsContext } from '../../../lib/tab-bar';
import { tabScreenOptions } from '../../../lib/tab-options';
import { theme } from '../../../lib/theme';

const TABS: readonly TabItem[] = [
  { name: 'index', title: 'Hoje', icon: 'today' },
  { name: 'promotions', title: 'Promoções', icon: 'promotions' },
  { name: 'agenda', title: 'Agenda', icon: 'agenda', main: true },
  { name: 'catalog', title: 'Catálogo', icon: 'catalog' },
  { name: 'business', title: 'Negócio', icon: 'business' },
];

/** Modo profissional: as abas de quem atende, para um negócio. */
export default function ProfessionalLayout() {
  const { businessId } = useLocalSearchParams<{ businessId: string }>();
  return (
    <RequireSession next={routes.business}>
      <ProBusinessContext value={businessId}>
        <InTabsContext value>
          <Tabs
            screenOptions={{ ...tabScreenOptions, header: () => <TopInset /> }}
            tabBar={(props) => <TabBar {...props} items={TABS} />}
          >
            {TABS.map(({ name, title }) => (
              <Tabs.Screen
                key={name}
                name={name}
                options={{
                  title,
                  // No Hoje o azul vai até o topo.
                  ...(name === 'index'
                    ? { header: () => <TopInset color={theme.color.brandPrimary} /> }
                    : {}),
                }}
              />
            ))}
          </Tabs>
        </InTabsContext>
      </ProBusinessContext>
    </RequireSession>
  );
}
