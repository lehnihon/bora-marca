import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { InviteWaveNotice } from '../screens/requests/InviteWaveNotice';

describe('aviso da liberação dos convites', () => {
  it('explica a regra de 6 horas e que a ordem das propostas não muda', async () => {
    render(
      <InviteWaveNotice
        wave={{ state: 'priority_first', standardReleaseAt: '2030-01-10T18:00:00.000Z' }}
      />,
    );
    expect(screen.getByText('Parte dos profissionais já recebeu o seu pedido')).toBeTruthy();
    expect(document.body.textContent).toContain('6 horas antes');
    expect(document.body.textContent).toContain('não muda a ordem das propostas');
    const results = await axe.run(document.body, { rules: { region: { enabled: false } } });
    expect(results.violations).toEqual([]);
  });

  it('depois da liberação, diz que todos receberam e que plano não dá posição melhor', () => {
    render(<InviteWaveNotice wave={{ state: 'all_invited', standardReleaseAt: null }} />);
    expect(
      screen.getByText('Todos os profissionais elegíveis já receberam o seu pedido'),
    ).toBeTruthy();
    expect(document.body.textContent).toContain('não dá posição melhor');
  });

  it('pedido direto não mostra nada', () => {
    const { container } = render(<InviteWaveNotice wave={null} />);
    expect(container.textContent).toBe('');
  });
});
