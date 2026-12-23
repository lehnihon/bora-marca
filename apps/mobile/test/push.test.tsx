import { fireEvent, render, screen } from '@testing-library/react-native';

import { PushPrompt } from '../components/PushPrompt';

jest.unmock('../lib/push');
const mockPermissions = jest.fn();
const mockRequestPermissions = jest.fn();
const mockToken = jest.fn();
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: (): unknown => mockPermissions(),
  requestPermissionsAsync: (): unknown => mockRequestPermissions(),
  getExpoPushTokenAsync: (input: unknown): unknown => mockToken(input),
  setNotificationChannelAsync: jest.fn(),
  AndroidImportance: { HIGH: 4 },
}));
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: 'projeto' } } } },
}));
jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

beforeEach(() => {
  mockPermissions.mockReset().mockResolvedValue({ granted: false, canAskAgain: true });
  mockRequestPermissions.mockReset().mockResolvedValue({ granted: true });
  mockToken.mockReset().mockResolvedValue({ data: 'ExponentPushToken[aparelho]' });
  mockRequest.mockReset().mockResolvedValue({ id: 'registro' });
});

describe('pedido de permissão de push', () => {
  it('só pede ao tocar e registra o aparelho', async () => {
    await render(<PushPrompt reason="Avisamos das respostas." />);
    const button = await screen.findByRole('button', { name: 'Ativar avisos' });
    expect(mockRequestPermissions).not.toHaveBeenCalled();
    await fireEvent.press(button);
    await new Promise((done) => setImmediate(done));
    expect(mockRequest).toHaveBeenCalledWith('/me/device-tokens', expect.anything(), {
      method: 'POST',
      body: {
        platform: expect.any(String) as string,
        token: 'ExponentPushToken[aparelho]',
        deviceName: null,
      },
    });
  });

  it('com a permissão negada de vez, não mostra nada', async () => {
    mockPermissions.mockResolvedValue({ granted: false, canAskAgain: false });
    await render(<PushPrompt reason="Avisamos das respostas." />);
    expect(screen.queryByText('Receber avisos no celular?')).toBeNull();
  });
});
