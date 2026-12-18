import { render, screen } from '@testing-library/react-native';

import { InviteWaveNotice } from '../screens/requests/InviteWaveNotice';

describe('aviso da liberação dos convites no app', () => {
  it('explica a regra de 6 horas e que a ordem das propostas não muda', async () => {
    await render(
      <InviteWaveNotice
        timezone="America/Sao_Paulo"
        wave={{ state: 'priority_first', standardReleaseAt: '2030-01-10T18:00:00.000Z' }}
      />,
    );
    expect(screen.getByText('Parte dos profissionais já recebeu o seu pedido')).toBeOnTheScreen();
    expect(screen.getByText(/6 horas antes/)).toBeOnTheScreen();
    expect(screen.getByText(/não muda a ordem das propostas/)).toBeOnTheScreen();
  });

  it('depois da liberação diz que plano não dá posição melhor; pedido direto não mostra nada', async () => {
    const { rerender } = await render(
      <InviteWaveNotice
        timezone="America/Sao_Paulo"
        wave={{ state: 'all_invited', standardReleaseAt: null }}
      />,
    );
    expect(screen.getByText(/Ter plano não dá posição melhor/)).toBeOnTheScreen();
    await rerender(<InviteWaveNotice timezone="America/Sao_Paulo" wave={null} />);
    expect(screen.queryByText(/profissionais/)).toBeNull();
  });
});
