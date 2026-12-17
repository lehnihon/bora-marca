import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const request = vi.fn();
vi.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => request(...args) },
}));

import { UseMyLocation } from '../screens/search/UseMyLocation';

const NEIGHBORHOOD = {
  id: 'b0e4c7a2-1111-4a11-8a11-000000000001',
  name: 'Centro',
  slug: 'centro',
  precision: 'neighborhood',
};

type Success = (position: {
  coords: { latitude: number; longitude: number; accuracy: number };
}) => void;
let getCurrentPosition: ReturnType<typeof vi.fn>;

beforeEach(() => {
  request.mockReset();
  getCurrentPosition = vi.fn();
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition },
  });
});
afterEach(() => {
  Reflect.deleteProperty(navigator, 'geolocation');
});

const grant = (accuracy = 20.4) =>
  getCurrentPosition.mockImplementation((ok: Success) => {
    ok({ coords: { latitude: -22.59, longitude: -46.53, accuracy } });
  });

describe('Usar minha localização', () => {
  it('não pede a posição antes do toque e explica que ela não é guardada', async () => {
    render(<UseMyLocation city="socorro" onFound={vi.fn()} />);
    expect(getCurrentPosition).not.toHaveBeenCalled();
    expect(screen.getByText(/não é guardada/)).toBeTruthy();
    const results = await axe.run(document.body, { rules: { region: { enabled: false } } });
    expect(results.violations).toEqual([]);
  });

  it('manda a posição só por POST, escolhe o bairro e não deixa a posição na tela', async () => {
    grant();
    request.mockResolvedValue({ neighborhood: NEIGHBORHOOD });
    const onFound = vi.fn();
    render(<UseMyLocation city="socorro" onFound={onFound} />);
    await userEvent.click(screen.getByRole('button', { name: 'Usar minha localização' }));
    await waitFor(() => {
      expect(onFound).toHaveBeenCalledWith('centro');
    });
    expect(request).toHaveBeenCalledWith(
      '/cities/socorro/neighborhoods/nearest',
      expect.anything(),
      { method: 'POST', body: { latitude: -22.59, longitude: -46.53, accuracyM: 20 } },
    );
    expect(screen.getByText('Bairro escolhido: Centro')).toBeTruthy();
    expect(document.body.textContent).not.toContain('-22.59');
    expect(window.location.href).not.toContain('22.59');
  });

  it('sem bairro para a posição, orienta a escolher na lista e não altera o campo', async () => {
    grant(900);
    request.mockResolvedValue({ neighborhood: null });
    const onFound = vi.fn();
    render(<UseMyLocation city="socorro" onFound={onFound} />);
    await userEvent.click(screen.getByRole('button', { name: 'Usar minha localização' }));
    expect(await screen.findByText('Não foi possível achar o seu bairro')).toBeTruthy();
    expect(onFound).not.toHaveBeenCalled();
  });

  it('permissão negada não chama a API e mantém o fluxo manual', async () => {
    getCurrentPosition.mockImplementation((_ok: Success, fail: () => void) => {
      fail();
    });
    const onFound = vi.fn();
    render(<UseMyLocation city="socorro" onFound={onFound} />);
    await userEvent.click(screen.getByRole('button', { name: 'Usar minha localização' }));
    expect(await screen.findByText('A localização não foi liberada')).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
    expect(onFound).not.toHaveBeenCalled();
  });

  it('falha da API vira aviso, sem derrubar a busca', async () => {
    grant();
    request.mockRejectedValue(new Error('indisponível'));
    render(<UseMyLocation city="socorro" onFound={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Usar minha localização' }));
    expect(await screen.findByText('Não foi possível consultar o bairro agora')).toBeTruthy();
  });
});
