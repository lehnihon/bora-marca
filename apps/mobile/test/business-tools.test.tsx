import { Toaster } from '../components/Toaster';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { BusinessToolsScreen } from '../screens/business/BusinessToolsScreen';

jest.mock('expo-router', () => ({ useRouter: jest.fn(), useFocusEffect: jest.fn() }));
const mockRequest = jest.fn();
jest.mock('../lib/api/client', () => ({
  api: { request: (...args: unknown[]): unknown => mockRequest(...args) },
}));

const BUSINESS = 'b0e4c7a2-1111-4a11-8a11-0000000000b1';
const tools = { booking: true, catalog: true, whatsapp: false };

describe('o que o cliente pode fazer', () => {
  it('quem pode escolhe receber os lembretes da equipe', async () => {
    mockRequest.mockImplementation((path: string) =>
      Promise.resolve(
        path.endsWith('/management') ? { id: BUSINESS, tools } : { operationalAlerts: false },
      ),
    );
    await render(
      <>
        <BusinessToolsScreen businessId={BUSINESS} />
        <Toaster />
      </>,
    );
    await fireEvent.press(
      await screen.findByRole('checkbox', { name: /lembretes dos atendimentos/ }),
    );
    mockRequest.mockResolvedValue({ enabled: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar avisos' }));
    expect(await screen.findByText('Avisos salvos')).toBeOnTheScreen();
    expect(mockRequest).toHaveBeenCalledWith(
      `/me/businesses/${BUSINESS}/operational-alerts`,
      expect.anything(),
      { method: 'PUT', body: { enabled: true } },
    );
  });
});
