import { Toaster } from '../components/Toaster';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';

const request = vi.fn<(...args: unknown[]) => unknown>();
vi.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]) => request(...args) },
}));

import { PointsScreen } from '../screens/points/PointsScreen';

const ID = '00000000-0000-4000-8000-000000000001';
const entry = {
  id: ID,
  points: 25,
  rule: 'profile_completed',
  createdAt: '2030-01-10T12:00:00.000Z',
  reversible: true,
};

describe('estorno de pontos', () => {
  it('busca por e-mail no corpo, pede o motivo e envia o estorno', async () => {
    request
      .mockResolvedValueOnce({ points: 25, entries: [entry] })
      .mockResolvedValueOnce({ points: 0, entries: [{ ...entry, reversible: false }] });
    const { container } = render(
      <>
        <PointsScreen />
        <Toaster />
      </>,
    );
    fireEvent.change(screen.getByLabelText('E-mail da conta'), {
      target: { value: 'conta@exemplo.test' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ver extrato' }));
    fireEvent.click(await screen.findByRole('button', { name: /^Estornar \+25/ }));
    fireEvent.change(screen.getByLabelText('Motivo'), { target: { value: 'Perfil falso.' } });
    expect((await axe.run(container)).violations).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar estorno' }));
    await waitFor(() => {
      expect(screen.getByText('Lançamento estornado. Saldo atual: 0 pontos')).toBeTruthy();
    });
    expect(request.mock.calls[1]?.[0]).toBe('/admin/point-reversals');
    expect(request.mock.calls[1]?.[2]).toMatchObject({
      body: { transactionId: ID, reason: 'Perfil falso.' },
    });
    expect(screen.queryByRole('button', { name: /^Estornar/ })).toBeNull();
  });
});
