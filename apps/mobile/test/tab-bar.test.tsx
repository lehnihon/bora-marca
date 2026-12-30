import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ComponentProps } from 'react';

import { TabBar, type TabItem } from '../components/TabBar';

const ITEMS: readonly TabItem[] = [
  { name: 'index', title: 'Início', icon: 'home' },
  { name: 'book', title: 'Marcar', icon: 'agenda', main: true },
];

describe('barra de abas', () => {
  it('nomeia o botão central só para o leitor de tela e abre a aba tocada', async () => {
    const navigateToTab = jest.fn();
    const props = {
      state: { index: 0, routes: ITEMS.map(({ name }) => ({ key: name, name })) },
      emitter: { emit: () => ({ defaultPrevented: false }) },
      navigateToTab,
      insets: { top: 0, right: 0, bottom: 0, left: 0 },
      descriptors: {},
    } as unknown as ComponentProps<typeof TabBar>;
    await render(<TabBar {...props} items={ITEMS} />);
    expect(screen.queryByText('Marcar')).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Marcar' }));
    expect(navigateToTab).toHaveBeenCalledWith('book');
  });
});
