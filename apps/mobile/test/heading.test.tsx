import { fireEvent, render, screen } from '@testing-library/react-native';

import { Heading } from '../components/Heading';

describe('Heading', () => {
  it('guarda a explicação atrás do ícone', async () => {
    await render(<Heading title="Oportunidades" info="Pedidos abertos na sua categoria." />);
    expect(screen.queryByText('Pedidos abertos na sua categoria.')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Sobre esta tela' }));
    expect(screen.getByText('Pedidos abertos na sua categoria.')).toBeOnTheScreen();
  });
});
