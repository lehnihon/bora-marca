import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const request = vi.fn<(path: string) => Promise<unknown>>();
vi.mock('../lib/api/client', () => ({ api: { request: (path: string) => request(path) } }));

import { TrackingSection } from '../screens/tracking/TrackingSection';

const session = (patch: object = {}) => ({
  id: 's1',
  status: 'active',
  canShare: true,
  lastPointAt: null,
  stale: false,
  position: null,
  ...patch,
});
const geolocation = (getCurrentPosition: Geolocation['getCurrentPosition']) => {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { getCurrentPosition },
  });
};
const base = { source: '/appointments/a1', pending: false, onStart: vi.fn() };

afterEach(() => {
  request.mockReset();
});

describe('rastreamento na web', () => {
  it('só pede a localização depois do consentimento', () => {
    const read = vi.fn();
    geolocation(read);
    const onStart = vi.fn();
    render(<TrackingSection {...base} onStart={onStart} canStart show={false} />);
    expect(screen.queryByText(/Compartilhar é opcional/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Estou a caminho e compartilhar posição' }));
    // O texto do consentimento vem antes; só o aceite inicia.
    expect(screen.getByText(/Compartilhar é opcional/)).toBeTruthy();
    expect(onStart).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Compartilhar e ir' }));
    expect(onStart).toHaveBeenCalledWith('2026-12-18');
    expect(read).not.toHaveBeenCalled();
  });

  it('acesso negado no navegador avisa e não envia', async () => {
    geolocation((_ok, failed) => {
      failed?.({} as GeolocationPositionError);
    });
    request.mockResolvedValue(session());
    const view = render(<TrackingSection {...base} canStart={false} show />);
    await waitFor(() => {
      expect(screen.getByText(/nada está sendo enviado/)).toBeTruthy();
    });
    expect(request.mock.calls.some(([path]) => path.endsWith('/points'))).toBe(false);
    view.unmount();
  });
});
