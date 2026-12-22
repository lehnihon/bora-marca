import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { CreditStatus } from '../components/CreditStatus';

describe('barra de créditos', () => {
  it('diz X de 5 em texto e como progresso, com a próxima recarga, e passa no axe', async () => {
    const { container } = render(
      <CreditStatus
        credits={{ balance: 3, limit: 5, nextRechargeAt: '2030-02-01T12:00:00.000Z' }}
      />,
    );
    expect(screen.getByRole('progressbar', { name: '3 de 5 créditos' })).toBeTruthy();
    expect(screen.getByText(/Próxima recarga do plano em 01\/02\/2030/)).toBeTruthy();
    expect((await axe.run(container)).violations).toEqual([]);
  });

  it('sem plano explica como ganhar e, com saldo zero, diz o motivo do bloqueio', () => {
    render(<CreditStatus credits={{ balance: 0, limit: 5, nextRechargeAt: null }} />);
    expect(screen.getByText(/não é possível enviar um pedido de propostas/)).toBeTruthy();
    expect(screen.getByText(/Você ganha créditos ao subir de nível/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver pontos e nível' })).toBeTruthy();
  });

  it('na revisão de um envio, avisa que usa 1 crédito que não volta', () => {
    render(<CreditStatus credits={{ balance: 2, limit: 5, nextRechargeAt: null }} spending />);
    expect(screen.getByText(/usa 1 crédito, que não volta/)).toBeTruthy();
  });
});
