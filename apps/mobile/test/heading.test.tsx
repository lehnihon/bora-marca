import { fireEvent, render, screen } from '@testing-library/react-native';

import { Heading } from '../components/Heading';

describe('Heading', () => {
  it('mostra a explicação num modal e fecha', async () => {
    await render(<Heading title="Oportunidades" info="Pedidos abertos na sua categoria." />);
    expect(screen.queryByText('Pedidos abertos na sua categoria.')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Sobre esta tela' }));
    expect(screen.getByText('Pedidos abertos na sua categoria.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Entendi' }));
    expect(screen.queryByText('Pedidos abertos na sua categoria.')).toBeNull();
  });
});
