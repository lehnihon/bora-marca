import type * as ExpoLocation from 'expo-location';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { UseMyLocation } from '../screens/search/UseMyLocation';

const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));
const mockPermission = jest.fn();
const mockPosition = jest.fn();
const fakeLocation = {
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: (): unknown => mockPermission(),
  getCurrentPositionAsync: (): unknown => mockPosition(),
} as unknown as typeof ExpoLocation;
const load = () => Promise.resolve(fakeLocation);

const NEIGHBORHOOD = {
  id: 'b0e4c7a2-1111-4a11-8a11-000000000001',
  name: 'Centro',
  slug: 'centro',
  precision: 'neighborhood',
};

beforeEach(() => {
  mockRequest.mockReset();
  mockPermission.mockReset();
  mockPosition.mockReset();
});

const press = () => fireEvent.press(screen.getByRole('button', { name: /Usar minha localização/ }));

describe('Usar minha localização no app', () => {
  it('não pede permissão nem posição antes do toque', async () => {
    await render(<UseMyLocation city="socorro" onFound={jest.fn()} loadLocation={load} />);
    expect(mockPermission).not.toHaveBeenCalled();
    expect(screen.getByText(/não é guardada/)).toBeOnTheScreen();
  });

  it('com permissão, manda a posição por POST e escolhe o bairro', async () => {
    mockPermission.mockResolvedValue({ granted: true });
    mockPosition.mockResolvedValue({
      coords: { latitude: -22.59, longitude: -46.53, accuracy: 20.4 },
    });
    mockRequest.mockResolvedValue({ neighborhood: NEIGHBORHOOD });
    const onFound = jest.fn();
    await render(<UseMyLocation city="socorro" onFound={onFound} loadLocation={load} />);
    await press();
    expect(await screen.findByText('Bairro escolhido: Centro')).toBeOnTheScreen();
    expect(onFound).toHaveBeenCalledWith('centro');
    expect(mockRequest).toHaveBeenCalledWith(
      '/cities/socorro/neighborhoods/nearest',
      expect.anything(),
      { method: 'POST', body: { latitude: -22.59, longitude: -46.53, accuracyM: 20 } },
    );
    expect(screen.queryByText(/-22\.59/)).toBeNull();
  });

  it('permissão negada não pede posição nem chama a API', async () => {
    mockPermission.mockResolvedValue({ granted: false });
    const onFound = jest.fn();
    await render(<UseMyLocation city="socorro" onFound={onFound} loadLocation={load} />);
    await press();
    expect(await screen.findByText('A localização não foi liberada')).toBeOnTheScreen();
    expect(mockPosition).not.toHaveBeenCalled();
    expect(mockRequest).not.toHaveBeenCalled();
    expect(onFound).not.toHaveBeenCalled();
  });

  it('sem bairro para a posição, mantém a escolha manual', async () => {
    mockPermission.mockResolvedValue({ granted: true });
    mockPosition.mockResolvedValue({ coords: { latitude: -23.5, longitude: -46.6, accuracy: 15 } });
    mockRequest.mockResolvedValue({ neighborhood: null });
    const onFound = jest.fn();
    await render(<UseMyLocation city="socorro" onFound={onFound} loadLocation={load} />);
    await press();
    expect(await screen.findByText('Não foi possível achar o seu bairro')).toBeOnTheScreen();
    expect(onFound).not.toHaveBeenCalled();
  });

  it('falha do aparelho ou da API vira aviso', async () => {
    mockPermission.mockRejectedValue(new Error('módulo ausente'));
    await render(<UseMyLocation city="socorro" onFound={jest.fn()} loadLocation={load} />);
    await press();
    await waitFor(() => {
      expect(screen.getByText('Não foi possível usar a localização agora')).toBeOnTheScreen();
    });
  });
});

describe('build sem o módulo nativo', () => {
  it('cai no fluxo manual em vez de quebrar a busca', async () => {
    const onFound = jest.fn();
    await render(
      <UseMyLocation
        city="socorro"
        onFound={onFound}
        loadLocation={() => Promise.reject(new Error('Cannot find native module ExpoLocation'))}
      />,
    );
    await press();
    expect(await screen.findByText('Não foi possível usar a localização agora')).toBeOnTheScreen();
    expect(onFound).not.toHaveBeenCalled();
  });
});
