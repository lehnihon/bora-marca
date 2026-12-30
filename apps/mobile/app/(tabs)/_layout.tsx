import { Redirect, Tabs } from 'expo-router';

import { TabBar, type TabItem } from '../../components/TabBar';
import { TopInset } from '../../components/TopInset';
import { useAccountType } from '../../hooks/useAccountType';
import { InTabsContext } from '../../lib/tab-bar';
import { tabScreenOptions } from '../../lib/tab-options';
import { theme } from '../../lib/theme';
import { LoadingScreen } from '../../screens/LoadingScreen';

const TABS: readonly TabItem[] = [
  { name: 'index', title: 'Início', icon: 'home' },
  { name: 'requests', title: 'Propostas', icon: 'proposals' },
  { name: 'book', title: 'Marcar', icon: 'agenda', main: true },
  { name: 'appointments', title: 'Agenda', icon: 'agenda' },
  { name: 'account', title: 'Conta', icon: 'account' },
];

/** Navegação nativa por abas, com ícone e nome. */
export default function TabsLayout() {
  const type = useAccountType();
  if (type === 'loading') return <LoadingScreen label="Carregando…" />;
  if (type === 'professional') return <Redirect href="/pro" />;
  return (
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
              // No Início e na Conta o azul vai até o topo da tela.
              header: () => (
                <TopInset
                  {...(name === 'index' || name === 'account'
                    ? { color: theme.color.brandPrimary }
                    : {})}
                />
              ),
            }}
          />
        ))}
      </Tabs>
    </InTabsContext>
  );
}
