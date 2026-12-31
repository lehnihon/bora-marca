import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { TrackingSection } from '../screens/tracking/TrackingSection';

const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

const session = (patch: object = {}) => ({
  id: 's1',
  status: 'active',
  canShare: true,
  lastPointAt: null,
  stale: false,
  position: null,
  ...patch,
});
const location = (granted: boolean) => {
  const getCurrentPositionAsync = jest.fn().mockResolvedValue({
    timestamp: Date.now(),
    coords: { latitude: -22.4, longitude: -46.9, accuracy: 12 },
  });
  const load = jest.fn().mockResolvedValue({
    Accuracy: { High: 4 },
    requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted }),
    getCurrentPositionAsync,
  });
  return { load, getCurrentPositionAsync };
};
const points = () =>
  (mockRequest.mock.calls as unknown[][]).filter(([path]) => String(path).endsWith('/points'));
const base = { source: '/appointments/a1', onStart: jest.fn() };

beforeEach(() => {
  mockRequest.mockReset();
});

describe('rastreamento no app', () => {
  it('mostra o texto antes de consentir e deixa ir sem compartilhar, sem ler a posição', async () => {
    const { load } = location(true);
    const onStart = jest.fn();
    await render(
      <TrackingSection {...base} onStart={onStart} canStart show={false} loadLocation={load} />,
    );
    expect(screen.queryByText(/Compartilhar é opcional/)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Estou a caminho sem compartilhar' }));
    expect(onStart).toHaveBeenLastCalledWith();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Estou a caminho e compartilhar posição' }),
    );
    // O texto do consentimento vem antes; só o aceite inicia.
    expect(screen.getByText(/Compartilhar é opcional/)).toBeOnTheScreen();
    expect(onStart).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Compartilhar e ir' }));
    expect(onStart).toHaveBeenLastCalledWith('2026-12-18');
    expect(load).not.toHaveBeenCalled();
  });

  it('envia a posição de quem consentiu e para quando ele pede', async () => {
    const { load } = location(true);
    mockRequest.mockImplementation((path: string) =>
      Promise.resolve(
        session(path.endsWith('/revoke') ? { status: 'cancelled', canShare: false } : {}),
      ),
    );
    const view = await render(
      <TrackingSection {...base} canStart={false} show loadLocation={load} />,
    );
    await waitFor(() => {
      expect(points()).toHaveLength(1);
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Parar de compartilhar' }));
    expect(await screen.findByText('Compartilhamento interrompido.')).toBeOnTheScreen();
    await view.unmount();
  });

  it('sem permissão nada é enviado; quem só acompanha não lê a própria posição', async () => {
    const denied = location(false);
    mockRequest.mockResolvedValue(session());
    const first = await render(
      <TrackingSection {...base} canStart={false} show loadLocation={denied.load} />,
    );
    expect(await screen.findByText(/nada está sendo enviado/)).toBeOnTheScreen();
    expect(points()).toHaveLength(0);
    await first.unmount();

    const viewer = location(true);
    mockRequest.mockResolvedValue(session({ canShare: false, stale: true }));
    const second = await render(
      <TrackingSection {...base} canStart={false} show loadLocation={viewer.load} />,
    );
    expect(await screen.findByText(/desatualizada/)).toBeOnTheScreen();
    expect(viewer.load).not.toHaveBeenCalled();
    await second.unmount();
  });
});
